"""Use only internal labels and counts in Actions Markdown. Keep source text in JSON."""
import os
from pathlib import Path
from evidence import REPORT, read, TODAY


def summary():
    cld=read(REPORT/'cld.json')
    result=read(REPORT/'portfolio.json')
    wfm=read(REPORT/'wfm.json')
    ref=cld['reference']['rate']
    lines=['# Haftalık kaynak kontrolü · '+TODAY, '']
    if cld['complete']:
        lines.append(f"CLD · {cld['offers']} teklif, {cld['prices']} fiyat bileşeni, {cld['free']} kota ve koşul. "
                     f"ECB {ref['date']} · 1 EUR = {ref['rate']} USD. {len(cld['changes'])} değer değişikliği.")
    else:
        lines.append('CLD paketi korunuyor. Doğrulanamayan satırlar cld.json içinde.')
    lines += ['',f"Diğer uygulamalar · {result['observations']} ayrı yapılandırılmış gözlem, "
              f"{result['documents']} belge, {len(result['failures'])} doğrulanamayan kaynak. "
              f"{len(result['review'])} inceleme sinyali. WFM taramasında {len(wfm['candidates'])} aday.",
              '', 'Tutar ve sürüm farkları, kaynak adresleri ve inceleme adayları **weekly-evidence** içinde. '
              'Belge sayısı bir iddianın yeniden doğrulandığı anlamına gelmez.', '',
              '| Uygulama | Kaynak | Yapılandırılmış | Belge | İnceleme | Doğrulanamadı |',
              '|---|---:|---:|---:|---:|---:|']
    for code,r in sorted(result['apps'].items()):
        row = 'Sabit' if r['fixed'] else str(r['sources'])
        lines.append(f"| {code.upper()} | {row} | {r['observed']} | {r['documents']} | {r['review']} | {r['unavailable']} |")
    for item in result['changes']:
        if item['app']=='lcl':
            lines.append('\nLCL · '+item['change'])
    text = '\n'.join(lines)+'\n'
    (REPORT/'summary.md').write_text(text)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with Path(os.environ['GITHUB_STEP_SUMMARY']).open('a') as out:
            out.write(text)
    if result['review'] or result['failures'] or wfm['candidates']:
        print('::warning::Source differences or exceptions are recorded in portfolio.json and wfm.json.')


if __name__=='__main__':
    summary()
