from common import *

def replay(trace,inputs):
    output=[]
    for row in trace:
        payload=inputs[row['input_id']]
        if fingerprint(payload)!=row['input_sha256']:raise ValueError('Input snapshot changed')
        if fingerprint(row['output'])!=row['output_sha256']:raise ValueError('Recorded output corrupted')
        output.append(row['output'])
    return output
def run():
    inputs={'a':{'tool':'lookup','key':'queue'},'b':{'tool':'summarize','event':'restart'}};trace=[]
    for key,payload in inputs.items():
        out={'id':key,'status':'recorded fixture response'}
        trace.append({'input_id':key,'input_sha256':fingerprint(payload),'output':out,'output_sha256':fingerprint(out)})
    output=replay(trace,inputs);changed={**inputs,'a':{'tool':'lookup','key':'billing'}}
    try:replay(trace,changed)
    except ValueError:blocked=True
    else:blocked=False
    return {'trace':trace,'replayed_outputs':output,'changed_snapshot_blocked':blocked,
            'checks':[check(output==replay(trace,inputs),'Deterministic snapshot replay'),check(blocked,'Changed input refused')],
            'scope':'Recorded authored tool responses replayed offline; no new LLM reasoning, provider calls or signatures. Hashes detect consistency, not authenticity.'}
