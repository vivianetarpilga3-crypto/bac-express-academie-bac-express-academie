"""Bac Express: démonstration temporaire, sans inscription ni données personnelles."""
import os, json, time, secrets, hashlib, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from http.cookies import SimpleCookie
from pathlib import Path
from urllib.parse import urlsplit
import ai_engine
BASE=Path(__file__).resolve().parent
ORIGIN=os.environ.get('RENDER_EXTERNAL_URL','http://localhost:8080').rstrip('/')
SECURE=ORIGIN.startswith('https://')
COOKIE='__Host-bac_pilot' if SECURE else 'bac_pilot'
TTL=1800
LOCK=threading.Lock()
SESSIONS={}
LESSONS=('suites','genetique','dissertation','derivation','meiose','problematique')
def token_hash(token): return hashlib.sha256(token.encode()).hexdigest()
def purge(now):
 for k in list(SESSIONS):
  if SESSIONS[k]['expires']<=now: SESSIONS.pop(k,None)
class Handler(BaseHTTPRequestHandler):
 def log_message(self,fmt,*args): pass
 def respond(self,status,body,kind='application/json; charset=utf-8',cookie=None):
  if not isinstance(body,bytes): body=json.dumps(body,ensure_ascii=False).encode()
  self.send_response(status)
  self.send_header('Content-Type',kind)
  self.send_header('Cache-Control','no-store')
  self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('Referrer-Policy','no-referrer')
  self.send_header('X-Frame-Options','DENY')
  self.send_header('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
  self.send_header('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  self.send_header('X-Robots-Tag','noindex, nofollow')
  if SECURE: self.send_header('Strict-Transport-Security','max-age=31536000')
  if cookie: self.send_header('Set-Cookie',cookie)
  self.send_header('Content-Length',str(len(body)))
  self.end_headers();self.wfile.write(body)
 def key(self):
  try:
   c=SimpleCookie(self.headers.get('Cookie',''))
   return token_hash(c[COOKIE].value) if COOKIE in c else ''
  except Exception:return ''
 def cookie(self,t,age):return f'{COOKIE}={t}; Path=/; Max-Age={age}; HttpOnly; SameSite=Strict'+('; Secure' if SECURE else '')
 def do_GET(self):
  path=urlsplit(self.path).path
  if path=='/api/ai/status':return self.respond(200,ai_engine.status())
  for p,f,m in [('/ai-studio','ai-studio.html','text/html; charset=utf-8'),('/ai-studio.js','ai-studio.js','application/javascript; charset=utf-8'),('/ai-studio.css','ai-studio.css','text/css; charset=utf-8')]:
   if path==p:return self.respond(200,(BASE/f).read_bytes(),m)
  if path=='/health':return self.respond(200,{'status':'ok','mode':'demo','registration':False,'payments':False})
  for p,f,m in [('/','account.html','text/html; charset=utf-8'),('/account.js','account.js','application/javascript; charset=utf-8'),('/account.css','account.css','text/css; charset=utf-8')]:
   if path==p:return self.respond(200,(BASE/f).read_bytes(),m)
  if path=='/api/me':
   with LOCK:
    purge(time.time());s=SESSIONS.get(self.key());out={'active':bool(s),'progress':sorted(s['progress']) if s else []}
   return self.respond(200,out)
  return self.respond(404,{'error':'Introuvable'})
 def do_POST(self):
  if urlsplit(self.path).path=='/api/ai/run':return ai_engine.handle(self,ORIGIN)
  if self.headers.get('Origin')!=ORIGIN or self.headers.get('X-Bac-Request')!='1' or self.headers.get('Content-Type')!='application/json':
   return self.respond(403,{'error':'Requête refusée'})
  try:
   n=int(self.headers.get('Content-Length','0'))
   if not 0<n<=1024: raise ValueError()
   data=json.loads(self.rfile.read(n))
   if not isinstance(data,dict):raise ValueError()
  except Exception:return self.respond(400,{'error':'Données invalides'})
  now=time.time(); path=urlsplit(self.path).path; key=self.key()
  with LOCK:
   purge(now);s=SESSIONS.get(key)
   if path=='/api/start':
    if s:return self.respond(200,{'active':True})
    if len(SESSIONS)>=500:return self.respond(503,{'error':'Capacité temporairement atteinte'})
    t=secrets.token_urlsafe(32);SESSIONS[token_hash(t)]={'expires':now+TTL,'progress':set()}
    return self.respond(200,{'active':True},cookie=self.cookie(t,TTL))
   if path=='/api/end':
    SESSIONS.pop(key,None);return self.respond(200,{'active':False},cookie=self.cookie('',0))
   if not s:return self.respond(401,{'error':'Session expirée ou absente'})
   if path=='/api/progress':
    lesson=data.get('lesson'); done=data.get('done')
    if not isinstance(lesson,str) or lesson not in LESSONS or type(done)!=bool:return self.respond(400,{'error':'Leçon invalide'})
    if done:s['progress'].add(lesson)
    else:s['progress'].discard(lesson)
    return self.respond(200,{'progress':sorted(s['progress'])})
   return self.respond(404,{'error':'Introuvable'})
if __name__=='__main__':
 ThreadingHTTPServer(('0.0.0.0',int(os.environ.get('PORT','8080'))),Handler).serve_forever()
