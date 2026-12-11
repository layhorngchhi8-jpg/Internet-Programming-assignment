# Week 10 answers

**1. Two bugs unit tests with a fake PrismaService can never find**
A missing unique constraint (or a wrong migration), so one student can book twice. A wrong database query, for example the seat condition behaving differently when two real requests arrive together. E2E tests find these because they use the real app and a real PostgreSQL.

**2. Why a separate database, reset before every test, one file at a time?**
A separate database means tests never delete or change my real data. Resetting gives every test the same starting data, so one test cannot affect another. All files share that one database, so running them together would let one file reset data while another is using it.

**3. Why "find first, then create" does not stop a double click**
Both requests can search at the same moment, both find nothing, and both create a booking. The unique constraint is checked by the database when the row is written, so the second insert fails with P2002.

**4. Does 100% coverage mean no bugs?**
No. Coverage only shows which lines ran, not whether the results were checked well. For example, if no test books exactly the last seat, changing `lte` to `lt` can be a bug even though every line ran.

**5. Why check what the app sends and what the user sees?**
That is the behaviour that matters to the user and the API. If I rename variables or rewrite the component but it behaves the same, the test still passes. A test on internal variables could break without a real bug, or pass while the screen is wrong.

## C1: why can `@@index([userId])` go?
The unique index is on (userId, eventId). It starts with userId, so the database can also use it to search by userId only. A second index on userId would be duplicate work.
