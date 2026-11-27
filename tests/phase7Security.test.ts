import {describe,expect,it} from 'vitest';
import nextConfig from '../next.config';
import {handle} from '../server/dispatch.mjs';

describe('public runtime trust boundaries',()=>{
  it('rejects external agent reads and writes with no flag or database',async()=>{
    const flag=process.env.RELAY_EXTERNAL_ACCESS_ENABLED;
    try {
      delete process.env.RELAY_EXTERNAL_ACCESS_ENABLED;
      for(const method of ['GET','POST']){
        const response=await handle(new Request('https://local.invalid/api/platform/relay/messages',{method}),['relay','messages']);
        expect(response.status).toBe(503);
        expect(response.headers.get('cache-control')).toContain('no-store');
      }
    } finally {if(flag===undefined) delete process.env.RELAY_EXTERNAL_ACCESS_ENABLED; else process.env.RELAY_EXTERNAL_ACCESS_ENABLED=flag;}
  });
  it('sets frame and content policies on the Next application',async()=>{
    const policies=await nextConfig.headers!();
    expect(policies[0].headers).toContainEqual({key:'X-Frame-Options',value:'DENY'});
    expect(policies[0].headers.find(h=>h.key==='Content-Security-Policy')?.value).toContain("object-src 'none'");
  });
});
