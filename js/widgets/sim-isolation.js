/* ==========================================================================
   sim-isolation.js — W3 simulator: isolation anomaly lab (lessons 10.6, 10.7).
   Two transactions, T1 and T2, run a scripted interleaving. The learner picks a scenario,
   an engine and an isolation level, then steps through the statements and sees each
   result, which statement waits for a lock, which is aborted, and the final table.
   Nothing here is computed from a model: every result, wait, error and final table is a
   RECORDING of the same script run with two concurrent JDBC sessions (autocommit off)
   against real servers on 2026-12-10:
     PostgreSQL 17.11 (postgres:17-alpine, pgJDBC 42.7.8)
     MySQL 8.4.13 InnoDB (mysql:8.4, Connector/J 9.5.0)
   A statement still running 2.5 s after it was sent is recorded as "waiting"; when it
   finishes later, that is recorded at the step that released it. Harness and transcripts:
   scratchpad verify/10.6/IsoLab.java, transcript-*.txt (see _research/phase4/notes-g10b.md).
   The explanations ("why") paraphrase the PostgreSQL 19 and MySQL 8.4 manuals.
   Test: tests/e2e/sim-isolation.test.js checks every recorded outcome.
   ========================================================================== */
(function () {
  'use strict';
  var LP = window.LP;
  var esc = LP.ui.esc;

  /* ---- recorded runs: RUNS[engine][level][scenario] = { ev: per-step events, fin: final table }
     event = [session 1|2, kind d(one)|b(locked, waiting)|q(ueued behind a waiting statement)|r(esumed), step no, result] ---- */
  var RUNS = {"pg":{"RU":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"100"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"200"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"3"]],[[2,"d",5,"UPDATE 3"]],[[2,"d",6,"3"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 301"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 50"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"70"]],[[2,"d",5,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"80"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"COMMIT"]]],"fin":"alice | f; bob | f"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"bob"]],[[2,"d",5,"COMMIT"]]],"fin":"alice | f; bob | t"}},"RC":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"100"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"200"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"3"]],[[2,"d",5,"UPDATE 3"]],[[2,"d",6,"3"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 301"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 50"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"70"]],[[2,"d",5,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"80"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"COMMIT"]]],"fin":"alice | f; bob | f"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"bob"]],[[2,"d",5,"COMMIT"]]],"fin":"alice | f; bob | t"}},"RR":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"100"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"2"]],[[2,"d",5,"UPDATE 2"]],[[2,"d",6,"2"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 300"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",5,"SKIPPED: transaction already aborted"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"50"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"COMMIT"]]],"fin":"alice | f; bob | f"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",5,"SKIPPED: transaction already aborted"]]],"fin":"alice | f; bob | t"}},"SER":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"100"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"2"]],[[2,"d",5,"UPDATE 2"]],[[2,"d",6,"2"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 300"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",5,"SKIPPED: transaction already aborted"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"50"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"ERROR 40001: could not serialize access due to read/write dependencies among transactions"]]],"fin":"alice | f; bob | t"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"ERROR 40001: could not serialize access due to concurrent update"]],[[2,"d",5,"SKIPPED: transaction already aborted"]]],"fin":"alice | f; bob | t"}}},"my":{"RU":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"200"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"200"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"3"]],[[2,"d",5,"UPDATE 3"]],[[2,"d",6,"3"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 301"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 50"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"70"]],[[2,"d",5,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"80"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"COMMIT"]]],"fin":"alice | 0; bob | 0"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"bob"]],[[2,"d",5,"COMMIT"]]],"fin":"alice | 0; bob | 1"}},"RC":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"100"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"200"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"3"]],[[2,"d",5,"UPDATE 3"]],[[2,"d",6,"3"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 301"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 50"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"70"]],[[2,"d",5,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"80"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"COMMIT"]]],"fin":"alice | 0; bob | 0"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"bob"]],[[2,"d",5,"COMMIT"]]],"fin":"alice | 0; bob | 1"}},"RR":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"d",2,"100"]],[[1,"d",3,"ROLLBACK"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"d",2,"INSERT 1"]],[[1,"d",3,"COMMIT"]],[[2,"d",4,"2"]],[[2,"d",5,"UPDATE 3"]],[[2,"d",6,"3"]],[[2,"d",7,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 301"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 50"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"d",3,"UPDATE 1"]],[[2,"b",4]],[[1,"d",5,"COMMIT"],[2,"r",4,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"70"]],[[2,"d",5,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"d",2,"UPDATE 1"]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"]],[[2,"d",5,"50"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"d",3,"UPDATE 1"]],[[2,"d",4,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"COMMIT"]]],"fin":"alice | 0; bob | 0"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"bob"]],[[2,"d",5,"COMMIT"]]],"fin":"alice | 0; bob | 1"}},"SER":{"dirtyRead":{"ev":[[[1,"d",1,"UPDATE 1"]],[[2,"b",2]],[[1,"d",3,"ROLLBACK"],[2,"r",2,"100"]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"]]],"fin":"1 | ana | 100"},"nonRepeatable":{"ev":[[[2,"d",1,"100"]],[[1,"b",2]],[[1,"q",3]],[[2,"d",4,"100"]],[[2,"d",5,"COMMIT"],[1,"r",2,"UPDATE 1"],[1,"r",3,"COMMIT"]]],"fin":"1 | ana | 200"},"phantom":{"ev":[[[2,"d",1,"2"]],[[1,"b",2]],[[1,"q",3]],[[2,"d",4,"2"]],[[2,"d",5,"UPDATE 2"]],[[2,"d",6,"2"]],[[2,"d",7,"COMMIT"],[1,"r",2,"INSERT 1"],[1,"r",3,"COMMIT"]]],"fin":"1 | ana | 101; 2 | ben | 81; 3 | cy | 300"},"lostUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"b",3]],[[2,"d",4,"ERROR 40001: Deadlock found when trying to get lock; try restarting transaction"],[1,"r",3,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"lostUpdateAtomic":{"ev":[[[1,"d",1,"100"]],[[2,"d",2,"100"]],[[1,"b",3]],[[2,"d",4,"ERROR 40001: Deadlock found when trying to get lock; try restarting transaction"],[1,"r",3,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"1 | ana | 70"},"lostUpdateForUpdate":{"ev":[[[1,"d",1,"100"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"70"]],[[2,"d",5,"UPDATE 1"]],[[2,"d",6,"COMMIT"]]],"fin":"1 | ana | 20"},"readSkew":{"ev":[[[2,"d",1,"50"]],[[1,"b",2]],[[1,"q",3]],[[1,"q",4]],[[2,"d",5,"50"]],[[2,"d",6,"COMMIT"],[1,"r",2,"UPDATE 1"],[1,"r",3,"UPDATE 1"],[1,"r",4,"COMMIT"]]],"fin":"1 | ana | 20; 2 | ben | 80"},"writeSkew":{"ev":[[[1,"d",1,"2"]],[[2,"d",2,"2"]],[[1,"b",3]],[[2,"d",4,"ERROR 40001: Deadlock found when trying to get lock; try restarting transaction"],[1,"r",3,"UPDATE 1"]],[[1,"d",5,"COMMIT"]],[[2,"d",6,"SKIPPED: transaction already aborted"]]],"fin":"alice | 0; bob | 1"},"writeSkewForUpdate":{"ev":[[[1,"d",1,"alice; bob"]],[[2,"b",2]],[[1,"d",3,"UPDATE 1"]],[[1,"d",4,"COMMIT"],[2,"r",2,"bob"]],[[2,"d",5,"COMMIT"]]],"fin":"alice | 0; bob | 1"}}}};

  var ENGINES = {
    pg: { label: 'PostgreSQL 17', version: 'PostgreSQL 17.11', def: 'RC' },
    my: { label: 'MySQL 8.4 InnoDB', version: 'MySQL 8.4.13 (InnoDB)', def: 'RR' }
  };
  var LEVELS = { RU: 'READ UNCOMMITTED', RC: 'READ COMMITTED', RR: 'REPEATABLE READ', SER: 'SERIALIZABLE' };
  var LV_ORDER = ['RU', 'RC', 'RR', 'SER'];

  function bal(fin, id) { var m = new RegExp('(?:^|; )' + id + ' \\| \\w+ \\| (-?\\d+)').exec(fin); return m ? +m[1] : null; }
  function onCall(fin, name) { var m = new RegExp(name + ' \\| (\\w+)').exec(fin); return m ? (m[1] === 't' || m[1] === '1' || m[1] === 'true') : null; }

  /* Each judge looks only at the recorded results R[step] (1-based), the error list and the final table. */
  var SCEN = {
    dirtyRead: { label: 'Dirty read: T2 reads while T1 has an uncommitted change', anomaly: 'Dirty read',
      table: 'accounts', setup: 'accounts: (1, ana, 100)', cols: ['id', 'owner', 'balance'],
      steps: [[1, 'UPDATE accounts SET balance = 200 WHERE id = 1'], [2, 'SELECT balance FROM accounts WHERE id = 1'], [1, 'ROLLBACK'],
        [2, 'SELECT balance FROM accounts WHERE id = 1'], [2, 'COMMIT']],
      judge: function (R, X) {
        if (R[2] === '200') return { cls: 'bad', tag: 'occurs', text: 'Dirty read: T2 saw 200, a value that was never committed (T1 rolled back).' };
        if (X.blocked[2]) return { cls: 'wait', tag: 'prevented (waits)', text: 'No dirty read: T2 had to wait until T1 finished, then read 100.' };
        return { cls: 'ok', tag: 'prevented', text: 'No dirty read: T2 read the last committed value, 100.' };
      } },
    nonRepeatable: { label: 'Non-repeatable read: T2 reads the same row twice', anomaly: 'Non-repeatable read',
      table: 'accounts', setup: 'accounts: (1, ana, 100)', cols: ['id', 'owner', 'balance'],
      steps: [[2, 'SELECT balance FROM accounts WHERE id = 1'], [1, 'UPDATE accounts SET balance = 200 WHERE id = 1'], [1, 'COMMIT'],
        [2, 'SELECT balance FROM accounts WHERE id = 1'], [2, 'COMMIT']],
      judge: function (R, X) {
        if (R[1] !== R[4]) return { cls: 'bad', tag: 'occurs', text: 'Non-repeatable read: the same SELECT returned ' + R[1] + ', then ' + R[4] + ' inside one transaction.' };
        if (X.blocked[1]) return { cls: 'wait', tag: 'prevented (waits)', text: 'Repeatable: T2 read ' + R[1] + ' twice because T1\'s UPDATE had to wait for T2 to finish.' };
        return { cls: 'ok', tag: 'prevented', text: 'Repeatable: T2 read ' + R[1] + ' both times, even though T1 committed 200 in between.' };
      } },
    phantom: { label: 'Phantom: T1 inserts a row that matches T2\'s WHERE clause', anomaly: 'Phantom',
      table: 'accounts', setup: 'accounts: (1, ana, 100), (2, ben, 80)', cols: ['id', 'owner', 'balance'],
      steps: [[2, 'SELECT count(*) FROM accounts WHERE balance > 50'], [1, 'INSERT INTO accounts VALUES (3, \'cy\', 300)'], [1, 'COMMIT'],
        [2, 'SELECT count(*) FROM accounts WHERE balance > 50'], [2, 'UPDATE accounts SET balance = balance + 1 WHERE balance > 50'],
        [2, 'SELECT count(*) FROM accounts WHERE balance > 50'], [2, 'COMMIT']],
      judge: function (R, X) {
        var upd = (R[5] || '').replace('UPDATE ', '');
        if (R[1] !== R[4]) return { cls: 'bad', tag: 'occurs', text: 'Phantom: the count went from ' + R[1] + ' to ' + R[4] + ' because a new matching row appeared.' };
        if (upd !== R[4]) return { cls: 'bad', tag: 'occurs (writes)', text: 'Reads are stable (count ' + R[4] + '), but the UPDATE changed ' + upd + ' rows: it touched the new row the SELECT could not see. Afterwards the count is ' + R[6] + '.' };
        if (X.blocked[1]) return { cls: 'wait', tag: 'prevented (waits)', text: 'No phantom: T1\'s INSERT waited until T2 committed.' };
        return { cls: 'ok', tag: 'prevented', text: 'No phantom: every read and the UPDATE saw the same ' + R[4] + ' rows; cy (inserted later) was left alone.' };
      } },
    lostUpdate: { label: 'Lost update: both read 100, then write back a computed value', anomaly: 'Lost update',
      table: 'accounts', setup: 'accounts: (1, ana, 100)', cols: ['id', 'owner', 'balance'],
      steps: [[1, 'SELECT balance FROM accounts WHERE id = 1'], [2, 'SELECT balance FROM accounts WHERE id = 1'],
        [1, 'UPDATE accounts SET balance = 70 WHERE id = 1', 'app: 100 − 30'], [2, 'UPDATE accounts SET balance = 50 WHERE id = 1', 'app: 100 − 50'],
        [1, 'COMMIT'], [2, 'COMMIT']],
      judge: function (R, X, fin) {
        var b = bal(fin, 1);
        if (b === 50) return { cls: 'bad', tag: 'occurs', text: 'Lost update: the balance is 50. T1\'s withdrawal of 30 vanished; the correct result is 20.' };
        return { cls: 'err', tag: 'prevented (abort)', text: 'No lost update: the balance is ' + b + ' and ' + X.errText + '. The application must retry that transaction.' };
      } },
    lostUpdateAtomic: { label: 'Fix 1: atomic UPDATE balance = balance − n', anomaly: 'Lost update (atomic fix)',
      table: 'accounts', setup: 'accounts: (1, ana, 100)', cols: ['id', 'owner', 'balance'],
      steps: [[1, 'SELECT balance FROM accounts WHERE id = 1'], [2, 'SELECT balance FROM accounts WHERE id = 1'],
        [1, 'UPDATE accounts SET balance = balance - 30 WHERE id = 1'], [2, 'UPDATE accounts SET balance = balance - 50 WHERE id = 1'],
        [1, 'COMMIT'], [2, 'COMMIT']],
      judge: function (R, X, fin) {
        var b = bal(fin, 1);
        if (b === 20) return { cls: 'ok', tag: 'correct', text: 'Correct: 100 − 30 − 50 = 20. The second UPDATE waited, then re-read the committed row.' };
        return { cls: 'err', tag: 'abort', text: 'The balance is ' + b + ' and ' + X.errText + '. No update was lost, but this level still aborts the second writer: retry it.' };
      } },
    lostUpdateForUpdate: { label: 'Fix 2: SELECT … FOR UPDATE before the write', anomaly: 'Lost update (FOR UPDATE fix)',
      table: 'accounts', setup: 'accounts: (1, ana, 100)', cols: ['id', 'owner', 'balance'],
      steps: [[1, 'SELECT balance FROM accounts WHERE id = 1 FOR UPDATE'], [2, 'SELECT balance FROM accounts WHERE id = 1 FOR UPDATE'],
        [1, 'UPDATE accounts SET balance = 70 WHERE id = 1', 'app: 100 − 30'], [1, 'COMMIT'],
        [2, 'UPDATE accounts SET balance = 20 WHERE id = 1', 'app: 70 − 50'], [2, 'COMMIT']],
      judge: function (R, X, fin) {
        var b = bal(fin, 1);
        if (b === 20) return { cls: 'wait', tag: 'correct (waits)', text: 'Correct: 20. T2\'s locking read waited for T1 and then saw 70.' };
        return { cls: 'err', tag: 'abort', text: 'The balance is ' + b + ' and ' + X.errText + '. Safe, but T2 must retry.' };
      } },
    readSkew: { label: 'Read skew: T2 reads two accounts while T1 moves 30 between them', anomaly: 'Read skew',
      table: 'accounts', setup: 'accounts: (1, ana, 50), (2, ben, 50); total 100', cols: ['id', 'owner', 'balance'],
      steps: [[2, 'SELECT balance FROM accounts WHERE id = 1'], [1, 'UPDATE accounts SET balance = balance - 30 WHERE id = 1'],
        [1, 'UPDATE accounts SET balance = balance + 30 WHERE id = 2'], [1, 'COMMIT'],
        [2, 'SELECT balance FROM accounts WHERE id = 2'], [2, 'COMMIT']],
      judge: function (R, X) {
        var t = (+R[1]) + (+R[5]);
        if (t !== 100) return { cls: 'bad', tag: 'occurs', text: 'Read skew: T2 saw ' + R[1] + ' + ' + R[5] + ' = ' + t + '. That total never existed: it mixes the state before and after the transfer.' };
        if (X.blocked[1]) return { cls: 'wait', tag: 'prevented (waits)', text: 'Consistent: T2 saw 50 + 50 = 100 because T1\'s transfer waited for T2\'s shared lock.' };
        return { cls: 'ok', tag: 'prevented', text: 'Consistent: T2 saw 50 + 50 = 100, the state before the transfer, from one snapshot.' };
      } },
    writeSkew: { label: 'Write skew: two doctors go off call; rule "at least one on call"', anomaly: 'Write skew',
      table: 'doctors', setup: 'doctors: (alice, on call), (bob, on call)', cols: ['name', 'on_call'],
      steps: [[1, 'SELECT count(*) FROM doctors WHERE on_call', 'app: 2 ≥ 2, so alice may leave'], [2, 'SELECT count(*) FROM doctors WHERE on_call', 'app: 2 ≥ 2, so bob may leave'],
        [1, 'UPDATE doctors SET on_call = false WHERE name = \'alice\''], [2, 'UPDATE doctors SET on_call = false WHERE name = \'bob\''],
        [1, 'COMMIT'], [2, 'COMMIT']],
      judge: function (R, X, fin) {
        if (!onCall(fin, 'alice') && !onCall(fin, 'bob')) return { cls: 'bad', tag: 'occurs', text: 'Write skew: both commits succeeded and nobody is on call. Each transaction kept the rule on its own; together they broke it.' };
        return { cls: 'err', tag: 'prevented (abort)', text: 'Rule kept: bob is still on call because ' + X.errText + '. A retry would see only 1 doctor on call.' };
      } },
    writeSkewForUpdate: { label: 'Fix: lock the rows you checked (FOR UPDATE)', anomaly: 'Write skew (FOR UPDATE fix)',
      table: 'doctors', setup: 'doctors: (alice, on call), (bob, on call)', cols: ['name', 'on_call'],
      steps: [[1, 'SELECT name FROM doctors WHERE on_call FOR UPDATE', 'app: 2 rows, so alice may leave'], [2, 'SELECT name FROM doctors WHERE on_call FOR UPDATE'],
        [1, 'UPDATE doctors SET on_call = false WHERE name = \'alice\''], [1, 'COMMIT'],
        [2, 'COMMIT', 'app: only 1 row came back, so bob stays']],
      judge: function (R, X) {
        if (X.errText) return { cls: 'err', tag: 'abort', text: 'Rule kept, but ' + X.errText + '. The retry would see only bob on call.' };
        return { cls: 'wait', tag: 'correct (waits)', text: 'Rule kept: T2 waited for T1\'s locks, then its query returned only ' + R[2] + ', so bob stayed on call.' };
      } }
  };
  var SC_ORDER = ['dirtyRead', 'nonRepeatable', 'phantom', 'lostUpdate', 'lostUpdateAtomic', 'lostUpdateForUpdate', 'readSkew', 'writeSkew', 'writeSkewForUpdate'];

  function why(sc, eng, lv) {
    var pg = eng === 'pg', ser = lv === 'SER', rr = lv === 'RR', weak = lv === 'RU' || lv === 'RC';
    var mySerLock = 'InnoDB SERIALIZABLE (autocommit off) turns every plain SELECT into SELECT … FOR SHARE, so reads take shared locks that writers must wait for.';
    var pgRU = pg && lv === 'RU' ? 'PostgreSQL has only three real levels: READ UNCOMMITTED behaves exactly like READ COMMITTED. ' : '';
    switch (sc) {
      case 'dirtyRead':
        if (pg) return pgRU + 'PostgreSQL never shows uncommitted data at any level. Thanks to MVCC, T2 reads the last committed row version instead of waiting.';
        if (lv === 'RU') return 'InnoDB READ UNCOMMITTED reads the newest version of the row, committed or not. That is the only level where InnoDB allows a dirty read.';
        if (ser) return mySerLock + ' T2\'s read waited for T1\'s exclusive row lock and returned 100 after the rollback.';
        return 'A consistent (non-locking) read: InnoDB rebuilds the last committed version from the undo log, so T2 neither waits nor sees 200.';
      case 'nonRepeatable':
        if (weak) return pgRU + 'At READ COMMITTED each statement takes a fresh snapshot, so the second SELECT sees what T1 committed in between.';
        if (pg) return 'At REPEATABLE READ and SERIALIZABLE, PostgreSQL takes one snapshot at T2\'s first statement and uses it for the whole transaction.';
        if (rr) return 'InnoDB REPEATABLE READ: consistent reads use the snapshot established by the transaction\'s first read.';
        return mySerLock + ' T1\'s UPDATE therefore waited for T2\'s shared lock until T2 committed.';
      case 'phantom':
        if (weak) return pgRU + 'Fresh snapshot per statement: the second count includes the newly committed row, and so does the UPDATE.';
        if (pg) return 'One snapshot for the whole transaction: PostgreSQL REPEATABLE READ allows no phantoms (stronger than the SQL standard requires). The UPDATE only sees the rows in that snapshot, so cy keeps 300.';
        if (rr) return 'The InnoDB twist: plain SELECTs read the snapshot (count 2), but UPDATE and DELETE act on the latest committed rows. The UPDATE changed 3 rows, including cy, which T2 could not "see". Once T2 has modified cy, that row becomes visible to it, so the last count is 3.';
        return mySerLock + ' Its shared next-key locks cover the scanned range, so T1\'s INSERT waited until T2 committed.';
      case 'lostUpdate':
        if (weak) return pgRU + 'T2\'s UPDATE waits for T1\'s row lock, then simply writes 50: a value computed from the stale read of 100. Nothing checks that the row changed.';
        if (pg) return 'T2 tried to update a row that another transaction changed after T2\'s snapshot began. PostgreSQL aborts it with SQLSTATE 40001 "could not serialize access due to concurrent update" (first updater wins). Retry the whole transaction: it will read 70.';
        if (rr) return 'This is the MySQL surprise, confirmed on 8.4.13: InnoDB REPEATABLE READ does not detect the conflict. After the lock wait, T2\'s UPDATE overwrites the newer committed value. Same outcome as READ COMMITTED.';
        return mySerLock + ' Both SELECTs hold shared locks, so each UPDATE waits for the other: a deadlock. InnoDB rolls back T2 (error 1213, SQLSTATE 40001) and T1 continues.';
      case 'lostUpdateAtomic':
        if (pg && !weak) return 'Even a self-relative UPDATE fails at REPEATABLE READ and above in PostgreSQL: the row changed after T2\'s snapshot, so 40001. Either retry, or run this kind of write at READ COMMITTED.';
        if (!pg && ser) return mySerLock + ' The earlier SELECTs hold shared locks, so the two UPDATEs deadlock and T2 is rolled back.';
        return pgRU + 'The expression balance − 50 is evaluated on the latest committed row after the wait (70), so both withdrawals apply.';
      case 'lostUpdateForUpdate':
        if (pg && !weak) return 'The locking read waits for T1. When T1 commits, the row has changed since T2\'s snapshot, so PostgreSQL raises 40001 instead of returning a value T2\'s snapshot cannot explain.';
        return pgRU + 'FOR UPDATE takes the row lock at read time. T2 waits, then reads the latest committed value (70), so its write is based on fresh data.';
      case 'readSkew':
        if (weak) return pgRU + 'The two reads come from different snapshots: one before and one after T1\'s commit.';
        if (pg || rr) return 'One snapshot for the whole transaction, so both balances come from the same moment.';
        return mySerLock + ' T1\'s first UPDATE waited for T2\'s shared lock on ana until T2 committed.';
      case 'writeSkew':
        if (weak || (rr)) return (pg && rr ? 'PostgreSQL REPEATABLE READ is snapshot isolation, which allows write skew. ' : pgRU) + 'Each transaction read 2 from its own snapshot and updated a different row. No row is written by both, so no lock conflict and no error: both commit.';
        if (pg) return 'SERIALIZABLE in PostgreSQL is Serializable Snapshot Isolation (SSI). It records what each transaction read (SIRead locks, which never block) and spots the cycle: T1 read bob\'s row, which T2 changed, and T2 read alice\'s row, which T1 changed. T2 fails at COMMIT with 40001.';
        return mySerLock + ' Both counts hold shared locks on both rows, so the two UPDATEs deadlock and InnoDB rolls back T2.';
      case 'writeSkewForUpdate':
        if (pg && !weak) return 'T2 waits for T1\'s row locks. When T1 commits, alice\'s row has changed since T2\'s snapshot, so 40001: retry.';
        if (pg) return pgRU + 'T2 waits for T1\'s row locks. After T1 commits, PostgreSQL READ COMMITTED re-checks WHERE on_call against the new row version, so alice drops out and only bob is returned.';
        return 'An InnoDB locking read waits for T1, then reads the latest committed rows: only bob is still on call.';
    }
    return '';
  }

  /* replay the recorded events of steps 0..k-1 */
  function replay(run, sc, k) {
    var n = sc.steps.length, st = [];
    for (var i = 0; i < n; i++) st.push({ status: 'pending', result: null, resumedAt: null });
    var msgs = [];
    for (var s = 0; s < k; s++) {
      run.ev[s].forEach(function (e) {
        var who = 'T' + e[0], no = e[2], x = st[no - 1], sql = sc.steps[no - 1][1];
        if (e[1] === 'b') { x.status = 'waiting'; msgs.push([s, who + ' waits: "' + sql + '" needs a lock held by the other transaction.']); return; }
        if (e[1] === 'q') { x.status = 'queued'; msgs.push([s, who + ' is still waiting on its previous statement, so "' + sql + '" cannot be sent yet.']); return; }
        var r = e[3];
        x.result = r; x.status = /^ERROR/.test(r) ? 'error' : /^SKIPPED/.test(r) ? 'skipped' : 'done';
        if (e[1] === 'r') x.resumedAt = s + 1;
        var pre = e[1] === 'r' ? who + ' resumes (step ' + no + ' was waiting): ' : who + ': ';
        if (x.status === 'error') msgs.push([s, pre + '"' + sql + '" fails with ' + r.replace(/^ERROR /, 'SQLSTATE ') + '. The transaction is rolled back.']);
        else if (x.status === 'skipped') msgs.push([s, who + ': ' + sql + ' has nothing to do: the transaction was already rolled back after its error.']);
        else msgs.push([s, pre + sql + ' → ' + r]);
      });
    }
    return { st: st, msgs: msgs };
  }

  function facts(run, sc) {
    var full = replay(run, sc, sc.steps.length), R = {}, blocked = {}, errs = [];
    full.st.forEach(function (x, i) { R[i + 1] = x.result; if (x.status === 'error') errs.push('T' + sc.steps[i][0] + ' failed with ' + x.result.replace(/^ERROR /, 'SQLSTATE ')); });
    run.ev.forEach(function (evs) { evs.forEach(function (e) { if (e[1] === 'b') blocked[e[0]] = true; }); });
    return { R: R, X: { blocked: blocked, errText: errs.join('; ') }, st: full.st };
  }
  function verdictOf(eng, lv, key) {
    var run = RUNS[eng][lv][key], sc = SCEN[key], f = facts(run, sc);
    return sc.judge(f.R, f.X, run.fin);
  }

  var CSS =
    '.iso .iso-meta{font-size:.85em;color:var(--muted);margin:0;overflow-wrap:anywhere}' +
    '.iso .iso-steps{list-style:none;margin:0;padding:0;display:grid;gap:6px}' +
    '.iso .iso-head,.iso .iso-step{display:grid;grid-template-columns:2em minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:start}' +
    '.iso .iso-head{font-size:.8em;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}' +
    '.iso .iso-no{font-variant-numeric:tabular-nums;color:var(--muted);font-size:.85em;padding-top:6px}' +
    '.iso .iso-cell{border:1px solid var(--border);border-radius:6px;padding:6px;min-width:0;font-size:.85em;background:var(--bg)}' +
    '.iso .iso-cell code{display:block;white-space:normal;overflow-wrap:anywhere;font-size:.92em;background:none;padding:0}' +
    '.iso .iso-step.next .iso-cell.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent)}' +
    '.iso .iso-step.pending .iso-cell.on{opacity:.6}' +
    '.iso .iso-note{display:block;color:var(--muted);font-style:italic;font-size:.9em}' +
    '.iso .iso-res{display:block;margin-top:4px;font-weight:600;overflow-wrap:anywhere}' +
    '.iso .iso-res.waiting,.iso .iso-res.queued{color:var(--warning)}.iso .iso-res.error{color:var(--danger)}.iso .iso-res.skipped{color:var(--muted)}' +
    '.iso .iso-cell.off{border-style:dashed;opacity:.35;min-height:1em}' +
    '.iso .iso-verdict{border-radius:8px;padding:10px;margin-top:10px;border:1px solid var(--border)}' +
    '.iso .iso-verdict.bad{background:var(--danger-soft);border-color:var(--danger)}.iso .iso-verdict.ok{background:var(--success-soft);border-color:var(--success)}' +
    '.iso .iso-verdict.wait,.iso .iso-verdict.err{background:var(--warning-soft);border-color:var(--warning)}' +
    '.iso .iso-verdict p{margin:.3em 0}' +
    '.iso .iso-matrix td,.iso .iso-matrix th{padding:2px 4px;text-align:left;vertical-align:middle}' +
    '.iso .iso-matrix th[scope=row]{font-weight:400;font-size:.85em;min-width:8em}' +
    '.iso .iso-mbtn{min-height:44px;min-width:44px;width:100%;font-size:.78em;padding:2px 4px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text);cursor:pointer}' +
    '.iso .iso-mbtn.bad{background:var(--danger-soft)}.iso .iso-mbtn.ok{background:var(--success-soft)}.iso .iso-mbtn.wait,.iso .iso-mbtn.err{background:var(--warning-soft)}' +
    '.iso .iso-mbtn.cur{outline:3px solid var(--accent);outline-offset:1px;font-weight:700}';

  function mount(slot) {
    if (!document.getElementById('sim-isolation-style')) { var stl = document.createElement('style'); stl.id = 'sim-isolation-style'; stl.textContent = CSS; document.head.appendChild(stl); }
    var uid = 'iso' + Math.floor(Math.random() * 1e6);
    var S = { eng: 'pg', lv: 'RC', sc: 'lostUpdate', qi: 0 };
    if (slot.dataset && slot.dataset.start) { var p = slot.dataset.start.split(','); if (SCEN[p[0]]) S.sc = p[0]; }

    slot.innerHTML =
      '<figure class="widget hm iso" aria-labelledby="' + uid + '-cap">' +
      '<figcaption id="' + uid + '-cap" class="widget-title">Isolation anomaly lab (recorded on real servers)</figcaption>' +
      '<div class="widget-controls">' +
      '<div class="hm-row"><label for="' + uid + '-sc">Scenario</label><select id="' + uid + '-sc">' +
      SC_ORDER.map(function (k) { return '<option value="' + k + '">' + esc(SCEN[k].label) + '</option>'; }).join('') + '</select></div>' +
      '<fieldset><legend>Engine</legend>' +
      '<label><input type="radio" name="' + uid + '-eng" value="pg"> ' + ENGINES.pg.label + '</label>' +
      '<label><input type="radio" name="' + uid + '-eng" value="my"> ' + ENGINES.my.label + '</label></fieldset>' +
      '<div class="hm-row"><label for="' + uid + '-lv">Isolation level</label><select id="' + uid + '-lv"></select></div>' +
      '<div class="hm-row"><button type="button" class="btn primary" data-iso="step">Step ▸</button>' +
      '<button type="button" class="btn" data-iso="runall">Run all ▸▸</button><button type="button" class="btn" data-iso="reset">Reset</button></div>' +
      '</div>' +
      '<p class="iso-meta"></p>' +
      '<div class="hm-status" aria-live="polite"></div>' +
      '<section class="hm-panel"><h4>Two sessions, one table</h4><div class="iso-head" aria-hidden="true"><span>#</span><span>T1</span><span>T2</span></div><ol class="iso-steps"></ol></section>' +
      '<div class="iso-verdict-host" aria-live="polite"></div>' +
      '<section class="hm-panel"><h4>What just happened (newest first)</h4><ol class="hm-log" aria-live="polite" aria-relevant="additions"></ol></section>' +
      '<section class="hm-panel"><h4>Outcome matrix: <span class="iso-meng"></span></h4><p class="iso-meta">Every cell is a recorded run; select one to load it. * marks the default level.</p><div class="table-wrap" tabindex="0"><table class="iso-matrix"><thead></thead><tbody></tbody></table></div></section>' +
      '</figure>';

    var $ = function (s) { return slot.querySelector(s); };

    function levelOptions() {
      $('#' + uid + '-lv').innerHTML = LV_ORDER.map(function (l) {
        return '<option value="' + l + '">' + LEVELS[l] + (ENGINES[S.eng].def === l ? ' (default)' : '') + '</option>';
      }).join('');
    }

    function render() {
      var sc = SCEN[S.sc], run = RUNS[S.eng][S.lv][S.sc], n = sc.steps.length;
      var rp = replay(run, sc, S.qi), done = S.qi >= n;
      $('#' + uid + '-sc').value = S.sc; $('#' + uid + '-lv').value = S.lv;
      slot.querySelectorAll('[name="' + uid + '-eng"]').forEach(function (r) { r.checked = r.value === S.eng; });
      $('.iso-meta').innerHTML = 'Start: <code>' + esc(sc.setup) + '</code>. Both sessions: autocommit off, <strong>' + LEVELS[S.lv] + '</strong>. Results recorded on ' +
        esc(ENGINES[S.eng].version) + ', 2026-12-10.';
      $('.hm-status').innerHTML = '<span>' + esc(sc.anomaly) + '</span><span>' + (done ? 'finished' : 'step ' + (S.qi + 1) + ' of ' + n + ' next') + '</span>';
      $('.iso-steps').innerHTML = sc.steps.map(function (stp, i) {
        var x = rp.st[i], cls = i < S.qi || x.status !== 'pending' ? x.status : 'pending', next = i === S.qi;
        var res = '';
        if (x.status === 'waiting') res = '<span class="iso-res waiting">⏳ waiting for a lock</span>';
        else if (x.status === 'queued') res = '<span class="iso-res queued">⏸ not sent: session is still waiting</span>';
        else if (x.status === 'done') res = '<span class="iso-res done">→ ' + esc(x.result) + (x.resumedAt ? ' (after waiting, released at step ' + x.resumedAt + ')' : '') + '</span>';
        else if (x.status === 'error') res = '<span class="iso-res error">✖ ' + esc(x.result) + '</span>';
        else if (x.status === 'skipped') res = '<span class="iso-res skipped">already rolled back</span>';
        var cell = '<div class="iso-cell on" aria-label="T' + stp[0] + ' step ' + (i + 1) + '"><code>' + esc(stp[1]) + '</code>' +
          (stp[2] ? '<span class="iso-note">' + esc(stp[2]) + '</span>' : '') + res + '</div>';
        var off = '<div class="iso-cell off" aria-hidden="true"></div>';
        return '<li class="iso-step ' + cls + (next ? ' next' : '') + '"><span class="iso-no">' + (i + 1) + '</span>' + (stp[0] === 1 ? cell + off : off + cell) + '</li>';
      }).join('');
      var vh = $('.iso-verdict-host');
      if (done) {
        var v = verdictOf(S.eng, S.lv, S.sc);
        var rows = run.fin.split('; ').map(function (r) { return r.split(' | '); });
        vh.innerHTML = '<div class="iso-verdict ' + v.cls + '"><p><strong>' + esc(v.tag.charAt(0).toUpperCase() + v.tag.slice(1)) + '.</strong> ' + esc(v.text) + '</p>' +
          '<p><strong>Why:</strong> ' + esc(why(S.sc, S.eng, S.lv)) + '</p>' +
          '<p><strong>Final ' + sc.table + ' table:</strong></p><div class="table-wrap" tabindex="0"><table><thead><tr>' + sc.cols.map(function (c) { return '<th scope="col">' + c + '</th>'; }).join('') + '</tr></thead><tbody>' +
          rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
      } else vh.innerHTML = '';
      var log = rp.msgs.slice().reverse();
      $('.hm-log').innerHTML = log.length ? log.map(function (m, i) { return '<li' + (i === 0 ? ' class="latest"' : '') + '>[step ' + (m[0] + 1) + '] ' + esc(m[1]) + '</li>'; }).join('')
        : '<li class="latest">Press Step to send the first statement.</li>';
      $('[data-iso="step"]').disabled = done; $('[data-iso="runall"]').disabled = done;
      // matrix
      $('.iso-meng').textContent = ENGINES[S.eng].label;
      $('.iso-matrix thead').innerHTML = '<tr><th scope="col">Scenario</th>' + LV_ORDER.map(function (l) { return '<th scope="col">' + l + (ENGINES[S.eng].def === l ? '*' : '') + '</th>'; }).join('') + '</tr>';
      $('.iso-matrix tbody').innerHTML = SC_ORDER.map(function (k) {
        return '<tr><th scope="row">' + esc(SCEN[k].anomaly) + '</th>' + LV_ORDER.map(function (l) {
          var v = verdictOf(S.eng, l, k), cur = k === S.sc && l === S.lv;
          return '<td><button type="button" class="iso-mbtn ' + v.cls + (cur ? ' cur' : '') + '" data-cell="' + k + ',' + l + '"' + (cur ? ' aria-current="true"' : '') +
            ' aria-label="' + esc(SCEN[k].anomaly + ', ' + LEVELS[l] + ': ' + v.tag) + '">' + esc(v.tag) + '</button></td>';
        }).join('') + '</tr>';
      }).join('');
    }

    function focusLog() { var lg = $('.hm-log'); lg.setAttribute('tabindex', '-1'); lg.focus({ preventScroll: true }); }

    slot.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === uid + '-sc') { S.sc = t.value; S.qi = 0; render(); }
      if (t.id === uid + '-lv') { S.lv = t.value; S.qi = 0; render(); }
      if (t.name === uid + '-eng') { S.eng = t.value; S.lv = ENGINES[S.eng].def; S.qi = 0; levelOptions(); render(); }
    });
    slot.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cell]');
      if (c) { var p = c.getAttribute('data-cell').split(','); S.sc = p[0]; S.lv = p[1]; S.qi = 0; render(); var sb = $('[data-iso="step"]'); sb.focus({ preventScroll: true }); return; }
      var b = e.target.closest('[data-iso]');
      if (!b || b.disabled) return;
      var a = b.getAttribute('data-iso'), n = SCEN[S.sc].steps.length;
      if (a === 'step' && S.qi < n) { S.qi++; render(); if (S.qi >= n) focusLog(); else $('[data-iso="step"]').focus(); }
      if (a === 'runall') { S.qi = n; render(); focusLog(); }
      if (a === 'reset') { S.qi = 0; render(); }
    });

    levelOptions();
    render();

    /* test hook (used by the automated browser checks only) */
    slot.isoState = function () {
      var sc = SCEN[S.sc], run = RUNS[S.eng][S.lv][S.sc], rp = replay(run, sc, S.qi);
      return { eng: S.eng, lv: S.lv, sc: S.sc, qi: S.qi, n: sc.steps.length, finished: S.qi >= sc.steps.length, final: S.qi >= sc.steps.length ? run.fin : null,
        steps: rp.st, verdict: S.qi >= sc.steps.length ? verdictOf(S.eng, S.lv, S.sc) : null,
        waits: run.ev.slice(0, S.qi).reduce(function (a, evs) { evs.forEach(function (e) { if (e[1] === 'b') a.push('T' + e[0] + '@' + e[2]); }); return a; }, []) };
    };
  }

  LP.widgets = LP.widgets || {};
  LP.widgets['sim-isolation'] = { mount: mount };
})();
