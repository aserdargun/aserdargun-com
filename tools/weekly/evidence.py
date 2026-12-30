"""HTTPS source collection. Never reuse downloaded bodies between runs."""
import concurrent.futures
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import urlsplit
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[2]
WORK = Path(os.environ['WEEKLY_WORK']).resolve()
REPORT = Path(os.environ['WEEKLY_REPORT']).resolve()
TODAY = dt.datetime.now(dt.timezone.utc).date().isoformat()
REPORT.mkdir(parents=True, exist_ok=True)
WORK.mkdir(parents=True, exist_ok=True)


def check(condition, message):
    if not condition:
        raise ValueError(message)


def read(path):
    return json.loads(Path(path).read_text())


def save(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')


def norm(text):
    return ' '.join(text.split())


def visible(body, rows=False):
    soup = BeautifulSoup(body, 'lxml')
    for elem in soup(['script', 'style', 'noscript', 'svg']):
        elem.decompose()
    if rows:
        return '\n'.join(' | '.join(norm(x.get_text(' ', strip=True)) for x in tr.select('th,td'))
                          for tr in soup.select('tr'))
    return norm(soup.get_text(' ', strip=True))


def fetch(url, path, extra_hosts=(), *, quick=False):
    check(url.startswith('https://') and not urlsplit(url).username, 'HTTPS required')
    result = subprocess.run([
        'curl', '--silent', '--show-error', '--compressed', '--location', '--proto', '=https',
        '--max-redirs', '5', '--connect-timeout', '12', '--max-time', '28' if quick else '100',
        '--retry', '1' if quick else '2', '--retry-max-time', '38' if quick else '230', '--retry-delay', '3', '--max-filesize', '12000000' if quick else '85000000',
        '--header', 'Accept-Language: en-US,en;q=0.9', '--output', str(path),
        '--write-out', '%{response_code}\t%{url_effective}', url,
    ], capture_output=True, text=True, timeout=325)
    code, _, dest = result.stdout.partition('\t')
    check(result.returncode == 0 and code == '200', 'HTTP ' + code + ' ' + result.stderr[:100])
    check(urlsplit(dest).hostname in (urlsplit(url).hostname, *extra_hosts), 'unexpected redirect: ' + dest[:90])
    body = path.read_bytes()
    check(body and dt.datetime.now(dt.timezone.utc).date().isoformat() == TODAY, 'empty or UTC day changed')
    return {'url': url, 'resolved': dest, 'sha256': hashlib.sha256(body).hexdigest(), 'checked': TODAY}


class Sources:
    def __init__(self, scope):
        self.directory = WORK / scope
        self.directory.mkdir(exist_ok=True)
        self.evidence = {}
        self.files = {}
        self.issues = []
        self.cache = {}

    def collect(self, urls, hosts=(), workers=5, *, quick=False):
        def retrieve(url):
            filename = self.directory / hashlib.sha256(url.encode()).hexdigest()
            try:
                return fetch(url, filename, hosts, quick=quick), filename
            except Exception as err:
                return {'url': url, 'error': str(err)[:230]}, None
        unique = list(dict.fromkeys(urls.values()))
        with concurrent.futures.ThreadPoolExecutor(workers) as pool:
            results = dict(zip(unique, pool.map(retrieve, unique)))
        for key, url in urls.items():
            detail, path = results[url]
            self.evidence[key] = detail.copy()
            if path:
                self.files[key] = path

    def path(self, k):
        if k not in self.files:
            raise ValueError(f"{k}: {self.evidence.get(k, {}).get('error', 'missing evidence')}")
        return self.files[k]

    def text(self, key, rows=False):
        if (key, rows) not in self.cache:
            self.cache[key, rows] = visible(self.path(key).read_bytes(), rows)
        return self.cache[key, rows]

    def json(self, key):
        return read(self.path(key))

    def check(self, label, action):
        try:
            action()
        except Exception as error:
            self.issues.append({'record': label, 'reason': str(error)[:320]})

