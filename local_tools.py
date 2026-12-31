"""Local-only routes. Never publish user workbooks or projects as site assets."""
import io,json,sqlite3,zipfile,math,time,os
from pathlib import Path

def database():
    folder=Path.home()/'.coredynamics'
    folder.mkdir(mode=0o700,exist_ok=True)
    db=sqlite3.connect(folder/'workspace.sqlite')
    db.execute('CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY, name TEXT, data TEXT)')
    return db

def handle(action,raw):
    if action=='manual':
        from pypdf import PdfReader
        pdf=PdfReader(io.BytesIO(raw))
        page=min(int(os.environ.get('CD_PDF_PAGE','1')),len(pdf.pages))
        if page<1: raise ValueError
        text=pdf.pages[page-1].extract_text()[:2400].strip()
        if not text: raise ValueError
        return dict(text=text,page=page)
    if action=='import':
        from openpyxl import load_workbook
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            if sum(i.file_size for i in z.infolist())>12_000_000: raise ValueError
        wb=load_workbook(io.BytesIO(raw),read_only=True,data_only=True,keep_links=False)
        rows=[]
        for i,(day,value) in enumerate(wb.active.iter_rows(max_col=2,values_only=True)):
            if i>5000: raise ValueError
            if hasattr(day,'strftime'): day=day.strftime('%Y-%m-%d')
            rows.append(f'{day},{value}')
        wb.close()
        return dict(csv='\n'.join(rows))
    data=json.loads(raw)
    if action=='report':
        from openpyxl import Workbook
        wb=Workbook()
        ws=wb.active
        ws.title='Simulation'
        ws.append(['Metric','Baseline','Current','Difference'])
        for name,x,y in data:
            if not name.replace(' ','').isalnum() or not all(math.isfinite(v) for v in [x,y]):raise ValueError
            ws.append([name,x,y,y-x])
        for col in 'ABCD':ws.column_dimensions[col].width=24
        buf=io.BytesIO()
        wb.save(buf)
        return buf.getvalue()
    if action not in ['save','list','load']: raise ValueError
    with database() as db:
        if action=='save':
            name=data['name'].strip()
            if not 0<len(name)<=60:raise ValueError
            db.execute('INSERT INTO projects(name,data) VALUES (?,?)',(name,json.dumps(data['settings'])))
        if action=='load':
            return json.loads(db.execute('SELECT data FROM projects WHERE id=?',(int(data['id']),)).fetchone()[0])
        return dict(items=db.execute('SELECT id,name FROM projects ORDER BY id DESC').fetchall())

def mqtt():
    import paho.mqtt.client as mqtt
    client=mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    topic=os.environ.get('MQTT_TOPIC','mill/telemetry')
    client.tls_set()
    if os.environ.get('MQTT_USER'):
        client.username_pw_set(os.environ['MQTT_USER'],os.environ.get('MQTT_PASSWORD'))
    def connected(c,userdata,flags,code,props):
        if not code:c.subscribe(topic)
    def message(c,userdata,msg):
        if msg.retain or len(msg.payload)>2048:return
        try:
            obj=json.loads(msg.payload)
            record={k:float(obj[k]) for k in ['rpm','temperature','vibration']}
            if not all(math.isfinite(v) for v in record.values()):return
            global latest
            latest=dict(record,received=time.time())
        except (ValueError,KeyError,TypeError,OverflowError):pass
    client.on_connect=connected
    client.on_message=message
    client.connect_async(os.environ['MQTT_HOST'],8883)
    client.loop_start()
    return client

latest={}
