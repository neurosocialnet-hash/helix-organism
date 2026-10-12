// One read-only SQLite snapshot supplies the three existing finance views.
export async function fetchFinanceSnapshot(fetchImpl=fetch){
 const response=await fetchImpl('http://127.0.0.1:3001/finance/bundle',{signal:AbortSignal.timeout(65000)});
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Finance HTTP '+response.status);
 if(data.state?.account!=='PAPER'||!data.report||data.reconcile?.ok!==true)throw Error('Finance snapshot missing or reconciliation failed');
 return {state:data.state,report:data.report,reconcile:data.reconcile};
}
