"""
build-aufgabe-mbz.py - prüft Aufgabe-<Thema>.xml, baut daraus eine Moodle-5.2-Aktivitätssicherung
Aufgabe-<Thema>.mbz (mod/assign inkl. Bewertungsraster/Rubric in grading.xml) sowie die Anleitung index.html.

Aufruf:
  python .agents/skills/moodle-aufgabe/scripts/build-aufgabe-mbz.py <Ordner>/Aufgabe-<Thema>.xml [--abschnitt <n>]
  python .agents/skills/moodle-aufgabe/scripts/build-aufgabe-mbz.py --pruefen <Ordner>/Aufgabe-<Thema>.mbz

Nur Python-Standardbibliothek (Windows und Mac, ab Python 3.9).
"""
import argparse
import hashlib
import html
import io
import os
import re
import sys
import tarfile
import time
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape as xml_escape

HERE = os.path.dirname(os.path.abspath(__file__))
TEMPLATE = os.path.join(os.path.dirname(HERE), 'templates', 'aufgabe-anleitung.html')
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(HERE))), 'gemeinsam', 'scripts'))
from mbz import IdGen, aus_profil  # noqa: E402  (.agents/gemeinsam/scripts)

# Eigene Moodle-Instanz aus dem Schulprofil (schule.txt); die Werte hier nur, wenn dort nichts steht. Den Site-Hash
# lässt die Aufgabe immer leer (0…0): Sie wird in einen bestehenden Kurs wiederhergestellt.
MOODLE_VERSION = aus_profil('Moodle-Version', '2026042005')
MOODLE_RELEASE = aus_profil('Moodle-Version', '5.2.5 (Build: 20261112)', 1)
BACKUP_VERSION = aus_profil('Moodle-Sicherung', '2026042000')
BACKUP_RELEASE = aus_profil('Moodle-Sicherung', '5.2', 1)
MOODLE_ADRESSE = aus_profil('Moodle-Adresse', 'https://moodle.example.org')
ASSIGN_MOD_VERSION = '2026042000'


def _cdata(text):
    return '<![CDATA[%s]]>' % text.replace(']]>', ']]]]><![CDATA[>')


def _int_attr(el, name, default):
    raw = (el.attrib.get(name) if el is not None else None)
    if raw is None or not str(raw).strip():
        return default
    try:
        return int(str(raw).strip())
    except ValueError:
        return None


def pruefe_xml(xml_pfad):
    """Liest und prüft Aufgabe-<Thema>.xml. Rückgabe: (daten_dict, fehler_liste)."""
    fehler = []
    if not os.path.isfile(xml_pfad):
        return None, ['Datei nicht gefunden: %s' % xml_pfad]
    try:
        tree = ET.parse(xml_pfad)
    except ET.ParseError as e:
        return None, ['XML-Fehler: %s' % e]
    root = tree.getroot()
    if root.tag != 'aufgabe':
        return None, ['Wurzelelement muss <aufgabe> sein (gefunden: <%s>).' % root.tag]

    thema = (root.findtext('thema') or '').strip()
    if not thema:
        fehler.append('<thema> fehlt oder ist leer.')

    abs_raw = (root.findtext('abschnitt') or '0').strip()
    try:
        abschnitt = int(abs_raw) if abs_raw else 0
        if abschnitt < 0:
            raise ValueError
    except ValueError:
        fehler.append('<abschnitt> muss eine nicht-negative ganze Zahl sein (gefunden: "%s").' % abs_raw)
        abschnitt = 0

    beschreibung = (root.findtext('beschreibung') or '').strip()
    if not beschreibung:
        fehler.append('<beschreibung> fehlt oder ist leer.')
    else:
        if re.search(r'<details[^>]*class=["\'][^"\']*\bsol\b', beschreibung, re.I):
            fehler.append('<beschreibung> darf keine Musterlösungen (<details class="sol">) enthalten.')
        if re.search(r'(?:src|href)\s*=\s*["\']https?://', beschreibung, re.I) and re.search(r'<img|<script|<link', beschreibung, re.I):
            fehler.append('<beschreibung> darf keine externen Bilder/Skripte einbetten.')

    abgabe_el = root.find('abgabe')
    dateien = _int_attr(abgabe_el, 'dateien', 1)
    max_mb = _int_attr(abgabe_el, 'max_mb', 20)
    texteingabe = _int_attr(abgabe_el, 'texteingabe', 0)
    team = _int_attr(abgabe_el, 'team', 0)
    dateitypen = (abgabe_el.attrib.get('dateitypen', '.pdf') if abgabe_el is not None else '.pdf').strip()

    if dateien is None or dateien < 0 or dateien > 20:
        fehler.append('abgabe/@dateien muss zwischen 0 und 20 liegen.')
        dateien = 1
    if max_mb is None or max_mb < 1 or max_mb > 500:
        fehler.append('abgabe/@max_mb muss zwischen 1 und 500 liegen.')
        max_mb = 20
    if texteingabe not in (0, 1):
        fehler.append('abgabe/@texteingabe muss 0 oder 1 sein.')
        texteingabe = 0
    if team not in (0, 1):
        fehler.append('abgabe/@team muss 0 oder 1 sein.')
        team = 0
    if dateien == 0 and texteingabe == 0:
        fehler.append('Mindestens Dateiabgabe (dateien > 0) oder Texteingabe (texteingabe="1") muss aktiv sein.')

    bew_el = root.find('bewertung')
    methode = (bew_el.attrib.get('methode', 'rubric') if bew_el is not None else 'rubric').strip().lower()
    if methode not in ('rubric', 'simple'):
        fehler.append('bewertung/@methode muss "rubric" oder "simple" sein (gefunden: "%s").' % methode)
        methode = 'rubric'
    bestehen_pct = _int_attr(bew_el, 'bestehen', 50)
    if bestehen_pct is None or bestehen_pct < 0 or bestehen_pct > 100:
        fehler.append('bewertung/@bestehen muss eine Prozentzahl von 0 bis 100 sein.')
        bestehen_pct = 50
    punkte_attr = _int_attr(bew_el, 'punkte', 0)

    raster_el = root.find('raster')
    raster_name = (raster_el.attrib.get('name', '').strip() if raster_el is not None else '') or ('Bewertungsraster ' + thema)
    kriterien = []
    if methode == 'rubric':
        if raster_el is None:
            fehler.append('Bei methode="rubric" fehlt das Element <raster>.')
        else:
            for k_idx, k_el in enumerate(raster_el.findall('kriterium'), 1):
                k_name = (k_el.attrib.get('name') or '').strip()
                if not k_name:
                    fehler.append('Kriterium %d: Attribut name fehlt.' % k_idx)
                stufen = []
                letzte_pts = -1
                for s_idx, s_el in enumerate(k_el.findall('stufe'), 1):
                    p_raw = (s_el.attrib.get('punkte') or '').strip()
                    try:
                        pts = int(p_raw)
                        if pts < 0:
                            raise ValueError
                    except ValueError:
                        fehler.append('Kriterium %d, Stufe %d: punkte muss eine ganze Zahl >= 0 sein.' % (k_idx, s_idx))
                        pts = max(0, letzte_pts + 1)
                    if pts <= letzte_pts:
                        fehler.append('Kriterium %d, Stufe %d: punkte (%d) müssen streng aufsteigend sein.' % (k_idx, s_idx, pts))
                    letzte_pts = pts
                    stext = (s_el.text or '').strip()
                    if not stext:
                        fehler.append('Kriterium %d, Stufe %d: Beschreibung der Stufe ist leer.' % (k_idx, s_idx))
                    stufen.append({'punkte': pts, 'text': stext})
                if len(stufen) < 2:
                    fehler.append('Kriterium %d ("%s"): mindestens 2 Stufen nötig.' % (k_idx, k_name))
                kriterien.append({'name': k_name, 'stufen': stufen})
            if not kriterien:
                fehler.append('<raster> enthält keine <kriterium>-Elemente.')
        max_punkte = sum(max((s['punkte'] for s in k['stufen']), default=0) for k in kriterien)
        if max_punkte <= 0:
            fehler.append('Die Punktesumme des Bewertungsrasters muss größer als 0 sein.')
        if punkte_attr and punkte_attr != max_punkte:
            fehler.append('bewertung/@punkte (%d) stimmt nicht mit der Raster-Summe (%d) überein.' % (punkte_attr, max_punkte))
    else:
        max_punkte = punkte_attr or 100
        if max_punkte <= 0:
            fehler.append('bewertung/@punkte muss größer als 0 sein.')

    bestehen_punkte = round(max_punkte * bestehen_pct / 100.0, 2)

    daten = {
        'thema': thema,
        'name': 'Aufgabe - ' + thema,
        'abschnitt': abschnitt,
        'beschreibung': beschreibung,
        'dateien': dateien,
        'dateitypen': dateitypen,
        'max_mb': max_mb,
        'texteingabe': texteingabe,
        'team': team,
        'methode': methode,
        'punkte': max_punkte,
        'bestehen_pct': bestehen_pct,
        'bestehen_punkte': bestehen_punkte,
        'raster_name': raster_name,
        'kriterien': kriterien,
    }
    return daten, fehler


def _assign_xml(d, inst_id, mod_id, ctx_id, jetzt, ids):
    max_bytes = d['max_mb'] * 1024 * 1024
    configs = [
        ('file', 'assignsubmission', 'enabled', '1' if d['dateien'] > 0 else '0'),
        ('file', 'assignsubmission', 'maxfilesubmissions', str(d['dateien'])),
        ('file', 'assignsubmission', 'maxsubmissionsizebytes', str(max_bytes)),
        ('file', 'assignsubmission', 'filetypeslist', d['dateitypen']),
        ('onlinetext', 'assignsubmission', 'enabled', str(d['texteingabe'])),
        ('comments', 'assignfeedback', 'enabled', '1'),
        ('editpdf', 'assignfeedback', 'enabled', '1'),
        ('comments', 'assignfeedback', 'commentinline', '0'),
    ]
    cfg_lines = []
    for plugin, subtype, cname, val in configs:
        cfg_lines.append(
            '      <plugin_config id="%d">\n'
            '        <plugin>%s</plugin>\n'
            '        <subtype>%s</subtype>\n'
            '        <name>%s</name>\n'
            '        <value>%s</value>\n'
            '      </plugin_config>' % (ids.neu(), plugin, subtype, cname, xml_escape(val))
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<activity id="%d" moduleid="%d" modulename="assign" contextid="%d">\n'
        '  <assign id="%d">\n'
        '    <name>%s</name>\n'
        '    <intro>%s</intro>\n'
        '    <introformat>1</introformat>\n'
        '    <alwaysshowdescription>1</alwaysshowdescription>\n'
        '    <submissiondrafts>0</submissiondrafts>\n'
        '    <sendnotifications>0</sendnotifications>\n'
        '    <sendlatenotifications>0</sendlatenotifications>\n'
        '    <sendstudentnotifications>1</sendstudentnotifications>\n'
        '    <duedate>0</duedate>\n'
        '    <cutoffdate>0</cutoffdate>\n'
        '    <gradingduedate>0</gradingduedate>\n'
        '    <allowsubmissionsfromdate>0</allowsubmissionsfromdate>\n'
        '    <grade>%d</grade>\n'
        '    <timemodified>%d</timemodified>\n'
        '    <completionsubmit>1</completionsubmit>\n'
        '    <requiresubmissionstatement>0</requiresubmissionstatement>\n'
        '    <teamsubmission>%d</teamsubmission>\n'
        '    <requireallteammemberssubmit>0</requireallteammemberssubmit>\n'
        '    <teamsubmissiongroupingid>0</teamsubmissiongroupingid>\n'
        '    <blindmarking>0</blindmarking>\n'
        '    <hidegrader>0</hidegrader>\n'
        '    <revealidentities>0</revealidentities>\n'
        '    <attemptreopenmethod>none</attemptreopenmethod>\n'
        '    <maxattempts>-1</maxattempts>\n'
        '    <markingworkflow>0</markingworkflow>\n'
        '    <markingallocation>0</markingallocation>\n'
        '    <preventsubmissionnotingroup>0</preventsubmissionnotingroup>\n'
        '    <activity></activity>\n'
        '    <activityformat>1</activityformat>\n'
        '    <timelimit>0</timelimit>\n'
        '    <submissionattachments>0</submissionattachments>\n'
        '    <userflags>\n'
        '    </userflags>\n'
        '    <submissions>\n'
        '    </submissions>\n'
        '    <grades>\n'
        '    </grades>\n'
        '    <plugin_configs>\n'
        '%s\n'
        '    </plugin_configs>\n'
        '    <overrides>\n'
        '    </overrides>\n'
        '  </assign>\n'
        '</activity>\n'
    ) % (inst_id, mod_id, ctx_id, inst_id, xml_escape(d['name']), _cdata(d['beschreibung']),
         d['punkte'], jetzt, d['team'], '\n'.join(cfg_lines))


def _grading_xml(d, jetzt, ids):
    if d['methode'] != 'rubric':
        return '<?xml version="1.0" encoding="UTF-8"?>\n<areas>\n</areas>\n'

    crit_blocks = []
    for c_idx, k in enumerate(d['kriterien'], 1):
        lvl_blocks = []
        for s in k['stufen']:
            lvl_blocks.append(
                '              <level id="%d">\n'
                '                <score>%.5f</score>\n'
                '                <definition>%s</definition>\n'
                '                <definitionformat>0</definitionformat>\n'
                '              </level>' % (ids.neu(), float(s['punkte']), xml_escape(s['text']))
            )
        crit_blocks.append(
            '          <criterion id="%d">\n'
            '            <sortorder>%d</sortorder>\n'
            '            <description>%s</description>\n'
            '            <descriptionformat>0</descriptionformat>\n'
            '            <levels>\n'
            '%s\n'
            '            </levels>\n'
            '          </criterion>' % (ids.neu(), c_idx, xml_escape(k['name']), '\n'.join(lvl_blocks))
        )

    options_json = (
        '{"sortlevelsasc":"1","lockzeropoints":"1","alwaysshowdefinition":"1",'
        '"showdescriptionteacher":"1","showdescriptionstudent":"1","showscoreteacher":"1",'
        '"showscorestudent":"1","enableremarks":"1","showremarksstudent":"1"}'
    )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<areas>\n'
        '  <area id="%d">\n'
        '    <areaname>submissions</areaname>\n'
        '    <activemethod>rubric</activemethod>\n'
        '    <definitions>\n'
        '      <definition id="%d">\n'
        '        <method>rubric</method>\n'
        '        <name>%s</name>\n'
        '        <description></description>\n'
        '        <descriptionformat>1</descriptionformat>\n'
        '        <status>20</status>\n'
        '        <copiedfromid>$@NULL@$</copiedfromid>\n'
        '        <timecreated>%d</timecreated>\n'
        '        <usercreated>2</usercreated>\n'
        '        <timemodified>%d</timemodified>\n'
        '        <usermodified>2</usermodified>\n'
        '        <timecopied>0</timecopied>\n'
        '        <options>%s</options>\n'
        '        <criteria>\n'
        '%s\n'
        '        </criteria>\n'
        '      </definition>\n'
        '    </definitions>\n'
        '  </area>\n'
        '</areas>\n'
    ) % (ids.neu(), ids.neu(), xml_escape(d['raster_name']), jetzt, jetzt, xml_escape(options_json), '\n'.join(crit_blocks))


def _grades_xml(d, inst_id, jetzt, ids):
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<activity_gradebook>\n'
        '  <grade_items>\n'
        '    <grade_item id="%d">\n'
        '      <categoryid>1</categoryid>\n'
        '      <itemname>%s</itemname>\n'
        '      <itemtype>mod</itemtype>\n'
        '      <itemmodule>assign</itemmodule>\n'
        '      <iteminstance>%d</iteminstance>\n'
        '      <itemnumber>0</itemnumber>\n'
        '      <iteminfo>$@NULL@$</iteminfo>\n'
        '      <idnumber></idnumber>\n'
        '      <calculation>$@NULL@$</calculation>\n'
        '      <gradetype>1</gradetype>\n'
        '      <grademax>%.5f</grademax>\n'
        '      <grademin>0.00000</grademin>\n'
        '      <scaleid>$@NULL@$</scaleid>\n'
        '      <outcomeid>$@NULL@$</outcomeid>\n'
        '      <gradepass>%.5f</gradepass>\n'
        '      <multfactor>1.00000</multfactor>\n'
        '      <plusfactor>0.00000</plusfactor>\n'
        '      <aggregationcoef>0.00000</aggregationcoef>\n'
        '      <aggregationcoef2>0.00000</aggregationcoef2>\n'
        '      <weightoverride>0</weightoverride>\n'
        '      <sortorder>1</sortorder>\n'
        '      <display>0</display>\n'
        '      <decimals>$@NULL@$</decimals>\n'
        '      <hidden>0</hidden>\n'
        '      <locked>0</locked>\n'
        '      <locktime>0</locktime>\n'
        '      <needsupdate>0</needsupdate>\n'
        '      <timecreated>%d</timecreated>\n'
        '      <timemodified>%d</timemodified>\n'
        '      <grade_grades>\n'
        '      </grade_grades>\n'
        '    </grade_item>\n'
        '  </grade_items>\n'
        '  <grade_letters>\n'
        '  </grade_letters>\n'
        '</activity_gradebook>\n'
    ) % (ids.neu(), xml_escape(d['name']), inst_id, float(d['punkte']), float(d['bestehen_punkte']), jetzt, jetzt)


def _module_xml(mod_id, sec_id, sec_num, jetzt):
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<module id="%d" version="%s">\n'
        '  <modulename>assign</modulename>\n'
        '  <sectionid>%d</sectionid>\n'
        '  <sectionnumber>%d</sectionnumber>\n'
        '  <idnumber></idnumber>\n'
        '  <added>%d</added>\n'
        '  <score>0</score>\n'
        '  <indent>0</indent>\n'
        '  <visible>0</visible>\n'
        '  <visibleoncoursepage>1</visibleoncoursepage>\n'
        '  <visibleold>0</visibleold>\n'
        '  <groupmode>0</groupmode>\n'
        '  <groupingid>0</groupingid>\n'
        '  <completion>0</completion>\n'
        '  <completiongradeitemnumber>$@NULL@$</completiongradeitemnumber>\n'
        '  <completionpassgrade>0</completionpassgrade>\n'
        '  <completionview>0</completionview>\n'
        '  <completionexpected>0</completionexpected>\n'
        '  <availability>$@NULL@$</availability>\n'
        '  <showdescription>0</showdescription>\n'
        '  <downloadcontent>1</downloadcontent>\n'
        '  <lang></lang>\n'
        '  <enableaitools>$@NULL@$</enableaitools>\n'
        '  <enabledaiactions>$@NULL@$</enabledaiactions>\n'
        '  <tags>\n'
        '  </tags>\n'
        '</module>\n'
    ) % (mod_id, ASSIGN_MOD_VERSION, sec_id, sec_num, jetzt)


def _moodle_backup_xml(d, mbz_name, mod_id, sec_id, jetzt):
    backup_id = hashlib.md5((mbz_name + str(jetzt)).encode('utf-8')).hexdigest()
    act_dir = 'activities/assign_%d' % mod_id
    act_key = 'assign_%d' % mod_id
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<moodle_backup>\n'
        '  <information>\n'
        '    <name>%s</name>\n'
        '    <moodle_version>%s</moodle_version>\n'
        '    <moodle_release>%s</moodle_release>\n'
        '    <backup_version>%s</backup_version>\n'
        '    <backup_release>%s</backup_release>\n'
        '    <backup_date>%d</backup_date>\n'
        '    <mnet_remoteusers>0</mnet_remoteusers>\n'
        '    <include_files>1</include_files>\n'
        '    <include_file_references_to_external_content>0</include_file_references_to_external_content>\n'
        '    <original_wwwroot>%s</original_wwwroot>\n'
        '    <original_site_identifier_hash>00000000000000000000000000000000</original_site_identifier_hash>\n'
        '    <original_course_id>1</original_course_id>\n'
        '    <original_course_format>onetopic</original_course_format>\n'
        '    <original_course_fullname>Beispielkurs</original_course_fullname>\n'
        '    <original_course_shortname>Beispiel</original_course_shortname>\n'
        '    <original_course_startdate>%d</original_course_startdate>\n'
        '    <original_course_enddate>0</original_course_enddate>\n'
        '    <original_course_contextid>2</original_course_contextid>\n'
        '    <original_system_contextid>1</original_system_contextid>\n'
        '    <details>\n'
        '      <detail backup_id="%s">\n'
        '        <type>activity</type>\n'
        '        <format>moodle2</format>\n'
        '        <interactive>1</interactive>\n'
        '        <mode>70</mode>\n'
        '        <execution>2</execution>\n'
        '        <executiontime>0</executiontime>\n'
        '      </detail>\n'
        '    </details>\n'
        '    <contents>\n'
        '      <activities>\n'
        '        <activity>\n'
        '          <moduleid>%d</moduleid>\n'
        '          <sectionid>%d</sectionid>\n'
        '          <modulename>assign</modulename>\n'
        '          <title>%s</title>\n'
        '          <directory>%s</directory>\n'
        '          <insubsection></insubsection>\n'
        '        </activity>\n'
        '      </activities>\n'
        '    </contents>\n'
        '    <settings>\n'
        '      <setting><level>root</level><name>filename</name><value>%s</value></setting>\n'
        '      <setting><level>root</level><name>users</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>anonymize</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>role_assignments</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>activities</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>blocks</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>files</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>filters</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>comments</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>badges</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>calendarevents</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>userscompletion</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>logs</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>grade_histories</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>groups</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>competencies</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>customfield</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>contentbankcontent</name><value>1</value></setting>\n'
        '      <setting><level>root</level><name>xapistate</name><value>0</value></setting>\n'
        '      <setting><level>root</level><name>legacyfiles</name><value>1</value></setting>\n'
        '      <setting><level>activity</level><activity>%s</activity><name>%s_included</name><value>1</value></setting>\n'
        '      <setting><level>activity</level><activity>%s</activity><name>%s_userinfo</name><value>0</value></setting>\n'
        '    </settings>\n'
        '  </information>\n'
        '</moodle_backup>\n'
    ) % (
        xml_escape(mbz_name), MOODLE_VERSION, MOODLE_RELEASE, BACKUP_VERSION, BACKUP_RELEASE,
        jetzt, xml_escape(MOODLE_ADRESSE), jetzt, backup_id, mod_id, sec_id, xml_escape(d['name']), act_dir,
        xml_escape(mbz_name), act_key, act_key, act_key, act_key,
    )


def baue_mbz(daten, ziel_mbz):
    jetzt = int(time.time())
    # Kennungen zufällig und eindeutig (wie beim KI-Chat): Zwei Aufgaben in einem Kurs (baue-kurs) dürfen nicht kollidieren.
    ids = IdGen()
    mod_id, inst_id, ctx_id, sec_id = ids.neu(), ids.neu(), ids.neu(), ids.neu()
    act = 'activities/assign_%d' % mod_id
    mbz_name = os.path.basename(ziel_mbz)

    dateien = {
        act + '/assign.xml': _assign_xml(daten, inst_id, mod_id, ctx_id, jetzt, ids),
        act + '/calendar.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<events>\n</events>\n',
        act + '/filters.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<filters>\n  <filter_actives>\n  </filter_actives>\n  <filter_configs>\n  </filter_configs>\n</filters>\n',
        act + '/grade_history.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<grade_history>\n  <grade_grades>\n  </grade_grades>\n</grade_history>\n',
        act + '/grades.xml': _grades_xml(daten, inst_id, jetzt, ids),
        act + '/grading.xml': _grading_xml(daten, jetzt, ids),
        act + '/inforef.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<inforef>\n</inforef>\n',
        act + '/module.xml': _module_xml(mod_id, sec_id, daten['abschnitt'], jetzt),
        act + '/roles.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<roles>\n  <role_overrides>\n  </role_overrides>\n  <role_assignments>\n  </role_assignments>\n</roles>\n',
        'badges.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<badges>\n</badges>\n',
        'completion.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<course_completion>\n</course_completion>\n',
        'files.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<files>\n</files>\n',
        'groups.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<groups>\n  <groupings>\n  </groupings>\n</groups>\n',
        'moodle_backup.log': '',
        'moodle_backup.xml': _moodle_backup_xml(daten, mbz_name, mod_id, sec_id, jetzt),
        'outcomes.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<outcomes_definition>\n</outcomes_definition>\n',
        'questions.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<question_categories>\n</question_categories>\n',
        'roles.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<roles_definition>\n</roles_definition>\n',
        'scales.xml': '<?xml version="1.0" encoding="UTF-8"?>\n<scales_definition>\n</scales_definition>\n',
    }

    ordner_liste = ['activities/', act + '/']
    index_zeilen = ['%s\td\t0\t?' % o for o in ordner_liste]
    for pfad in sorted(dateien):
        b = dateien[pfad].encode('utf-8')
        index_zeilen.append('%s\tf\t%d\t%d' % (pfad, len(b), jetzt))
    archiv_index = ('Moodle archive file index. Count: %d\n' % len(index_zeilen)) + '\n'.join(index_zeilen) + '\n'

    with tarfile.open(ziel_mbz, 'w:gz') as tf:
        def _add_bytes(name, raw):
            ti = tarfile.TarInfo(name=name)
            ti.size = len(raw)
            ti.mtime = jetzt
            ti.mode = 0o644
            tf.addfile(ti, io.BytesIO(raw))

        _add_bytes('.ARCHIVE_INDEX', archiv_index.encode('utf-8'))
        for o in ordner_liste:
            ti = tarfile.TarInfo(name=o.rstrip('/'))
            ti.type = tarfile.DIRTYPE
            ti.mtime = jetzt
            ti.mode = 0o755
            tf.addfile(ti)
        for pfad in sorted(dateien):
            _add_bytes(pfad, dateien[pfad].encode('utf-8'))


def pruefe_mbz(mbz_pfad):
    """Prüft eine gebaute Aufgaben-.mbz. Rückgabe: fehler_liste."""
    fehler = []
    if not os.path.isfile(mbz_pfad):
        return ['Datei nicht gefunden: %s' % mbz_pfad]
    try:
        with tarfile.open(mbz_pfad, 'r:gz') as tf:
            namen = set(tf.getnames())
            if '.ARCHIVE_INDEX' not in namen:
                fehler.append('.ARCHIVE_INDEX fehlt.')
            if 'moodle_backup.xml' not in namen:
                return fehler + ['moodle_backup.xml fehlt.']
            mb = ET.fromstring(tf.extractfile('moodle_backup.xml').read())
            akts = list(mb.iterfind('information/contents/activities/activity'))
            if len(akts) != 1 or akts[0].findtext('modulename') != 'assign':
                return fehler + ['Erwartet genau eine assign-Aktivität in moodle_backup.xml.']
            verz = akts[0].findtext('directory')
            for pflicht in ('assign.xml', 'grading.xml', 'grades.xml', 'module.xml'):
                if verz + '/' + pflicht not in namen:
                    fehler.append('%s/%s fehlt.' % (verz, pflicht))
            if fehler:
                return fehler
            grades = ET.fromstring(tf.extractfile(verz + '/grades.xml').read())
            grademax = float(grades.findtext('.//grade_item/grademax') or '0')
            grading = ET.fromstring(tf.extractfile(verz + '/grading.xml').read())
            methode = grading.findtext('.//area/activemethod')
            if methode == 'rubric':
                kriterien = grading.findall('.//criteria/criterion')
                if not kriterien:
                    fehler.append('Rubric aktiv, aber keine Kriterien in grading.xml.')
                summe = 0.0
                for k in kriterien:
                    scores = [float(s.text or '0') for s in k.findall('levels/level/score')]
                    if len(scores) < 2:
                        fehler.append('Kriterium hat weniger als 2 Stufen.')
                    summe += max(scores) if scores else 0.0
                if abs(summe - grademax) > 0.001:
                    fehler.append('Rubric-Summe (%.2f) != grademax (%.2f).' % (summe, grademax))
    except (tarfile.TarError, ET.ParseError) as e:
        fehler.append('Archiv/XML-Fehler: %s' % e)
    return fehler


def baue_anleitung(xml_pfad, mbz_pfad, d):
    with open(TEMPLATE, encoding='utf-8') as f:
        tpl = f.read()

    abgabe_teile = []
    if d['dateien'] > 0:
        abgabe_teile.append('Dateiabgabe: max. %d Datei(en), %d MB (%s)' % (
            d['dateien'], d['max_mb'], d['dateitypen'] or 'alle Dateitypen'))
    if d['texteingabe']:
        abgabe_teile.append('Texteingabe online')

    zeilen = [
        ('Abgabetypen', ' + '.join(abgabe_teile)),
        ('Gruppenabgabe', 'Ja' if d['team'] else 'Nein (Einzelabgabe)'),
        ('Bewertungsmethode', 'Bewertungsraster (Rubric)' if d['methode'] == 'rubric' else 'Einfache direkte Bewertung'),
        ('Höchstpunktzahl', '%d Punkte' % d['punkte']),
        ('Bestehensgrenze', '%.1f Punkte (%d %%)' % (d['bestehen_punkte'], d['bestehen_pct'])),
        ('Sichtbarkeit nach Wiederherstellung', 'Verborgen (erst nach Terminsetzung freischalten)'),
    ]
    einst_html = '\n    '.join(
        '<div class="row"><div class="lab">%s</div><div class="val">%s</div></div>'
        % (html.escape(k), html.escape(v))
        for k, v in zeilen
    )

    if d['methode'] == 'rubric':
        max_stufen = max(len(k['stufen']) for k in d['kriterien'])
        th_stufen = ''.join('<th>Stufe %d</th>' % i for i in range(1, max_stufen + 1))
        rows = []
        for k in d['kriterien']:
            cells = ['<td class="krit">%s</td>' % html.escape(k['name'])]
            for s in k['stufen']:
                cells.append('<td>%s<br><span class="pts">%d P.</span></td>' % (html.escape(s['text']), s['punkte']))
            for _ in range(max_stufen - len(k['stufen'])):
                cells.append('<td>–</td>')
            rows.append('<tr>%s</tr>' % ''.join(cells))
        raster_html = (
            '<table class="rubric"><thead><tr><th>Kriterium</th>%s</tr></thead>'
            '<tbody>%s</tbody></table>'
        ) % (th_stufen, ''.join(rows))
        raster_titel = '%s (gesamt %d Punkte)' % (d['raster_name'], d['punkte'])
    else:
        raster_titel = 'Bewertung'
        raster_html = '<p>Einfache direkte Bewertung bis maximal <strong>%d Punkte</strong> (ohne Bewertungsraster).</p>' % d['punkte']

    seite = (
        tpl.replace('{{NAME}}', html.escape(d['name']))
        .replace('{{MBZ}}', html.escape(os.path.basename(mbz_pfad)))
        .replace('{{XML}}', html.escape(os.path.basename(xml_pfad)))
        .replace('{{ABSCHNITT}}', str(d['abschnitt']))
        .replace('{{BESCHREIBUNG}}', d['beschreibung'])
        .replace('{{EINSTELLUNGEN}}', einst_html)
        .replace('{{RASTER_TITEL}}', html.escape(raster_titel))
        .replace('{{RASTER_HTML}}', raster_html)
    )
    ziel = os.path.join(os.path.dirname(os.path.abspath(xml_pfad)), 'index.html')
    with open(ziel, 'w', encoding='utf-8', newline='\n') as f:
        f.write(seite)
    return ziel


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser(description='Baut eine Moodle-Aufgaben-.mbz (inkl. Rubric) und Anleitung index.html.')
    ap.add_argument('xml', nargs='?', help='Pfad zur Aufgabe-<Thema>.xml')
    ap.add_argument('--abschnitt', type=int, help='Kursabschnitt-Nummer überschreiben')
    ap.add_argument('--pruefen', metavar='MBZ', help='Bestehende .mbz prüfen')
    args = ap.parse_args()

    if args.pruefen:
        fehler = pruefe_mbz(args.pruefen)
        if fehler:
            print('FEHLER in %s:' % args.pruefen)
            for f in fehler:
                print('  - %s' % f)
            return 1
        print('OK: %s ist gültig.' % args.pruefen)
        return 0

    if not args.xml:
        ap.error('Bitte eine Aufgabe-<Thema>.xml oder --pruefen <mbz> angeben.')

    daten, fehler = pruefe_xml(args.xml)
    if fehler:
        print('FEHLER in %s:' % args.xml)
        for f in fehler:
            print('  - %s' % f)
        return 1

    if args.abschnitt is not None:
        daten['abschnitt'] = args.abschnitt

    ordner = os.path.dirname(os.path.abspath(args.xml))
    stamm = os.path.splitext(os.path.basename(args.xml))[0]
    ziel_mbz = os.path.join(ordner, stamm + '.mbz')

    baue_mbz(daten, ziel_mbz)
    mbz_fehler = pruefe_mbz(ziel_mbz)
    if mbz_fehler:
        print('FEHLER in erzeugter .mbz:')
        for f in mbz_fehler:
            print('  - %s' % f)
        return 1

    ziel_html = baue_anleitung(args.xml, ziel_mbz, daten)
    print('OK: %s (%d Punkte, %s) -> %s und %s erzeugt.' % (
        daten['name'], daten['punkte'], daten['methode'], ziel_mbz, ziel_html))
    return 0


if __name__ == '__main__':
    sys.exit(main())
