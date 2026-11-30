const assert = require('node:assert/strict');
const test = require('node:test');
const { harness } = require('./helpers/database.cjs');

test('Миграция веса, редактирование и восстановление всех замеров через бэкап', async () => {
    const h = harness(`CREATE TABLE body_weight_entries (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL UNIQUE, weight_kg REAL NOT NULL CHECK(weight_kg > 0)); INSERT INTO body_weight_entries(date,weight_kg) VALUES('2026-02-23',78.65);`);
    try {
        await h.load('src/db/init').initializeDatabase();
        const service = h.load('src/services/data').bodyWeightService;
        const transfer = h.load('src/services/transfer').transferService;
        const [old] = await service.list();
        assert.equal(old.weight_kg, 78.65); assert.equal(old.chest_cm, null);
        const values = { weight_kg: 78.65, chest_cm: 102.25, waist_cm: 81.5, hips_cm: 99.75, biceps_cm: 36.25, thigh_cm: 59.5, calf_cm: 38.75 };
        await service.save({ id: old.id, date: old.date, values });
        await service.save({ date: '2026-02-24', values: { ...values, weight_kg: null, waist_cm: null } });
        const backup = await transfer.export('workout-logger-backup');
        await transfer.restore(JSON.stringify(backup));
        const restored = await transfer.export('workout-logger-backup');
        assert.deepEqual(restored.bodyWeight, backup.bodyWeight);
        const [edited] = (await service.list()).filter(item => item.id === old.id);
        assert.equal(edited.biceps_cm, 36.25);
        const legacy = { ...backup, bodyWeight: [{ id: 10, date: '2026-02-22', weight_kg: 70.125 }] };
        await transfer.restore(JSON.stringify(legacy));
        const [legacyEntry] = await service.list();
        assert.equal(legacyEntry.weight_kg, 70.125); assert.equal(legacyEntry.calf_cm, null);
    } finally { h.sqlite.close(); }
});

test('Отдельные показатели одной даты не теряются при переносе и удалении', async () => {
    const h = harness();
    try {
        await h.load('src/db/init').initializeDatabase();
        const service = h.load('src/services/data').bodyWeightService;
        await service.saveMeasurement({ date: '2026-02-23', field: 'weight_kg', value: 80 });
        await service.saveMeasurement({ date: '2026-02-23', field: 'waist_cm', value: 82.5 });
        let [entry] = await service.list();
        assert.equal(entry.weight_kg, 80); assert.equal(entry.waist_cm, 82.5);
        await service.saveMeasurement({ id: entry.id, date: '2026-02-24', field: 'waist_cm', value: 81.25 });
        let entries = await service.list();
        assert.equal(entries.length, 2); assert.equal(entries[0].waist_cm, 81.25); assert.equal(entries[1].weight_kg, 80);
        await service.saveMeasurement({ date: '2026-02-24', field: 'chest_cm', value: 100 });
        await service.saveMeasurement({ id: entries[1].id, date: '2026-02-24', field: 'weight_kg', value: 81 });
        entries = await service.list();
        assert.equal(entries.length, 1); assert.equal(entries[0].chest_cm, 100); assert.equal(entries[0].waist_cm, 81.25); assert.equal(entries[0].weight_kg, 81);
        await assert.rejects(() => service.saveMeasurement({ date: '2026-02-24', field: 'weight_kg', value: 82 }), /замер этого показателя/);
        await service.removeMeasurement({ id: entries[0].id, field: 'waist_cm' });
        [entry] = await service.list();
        assert.equal(entry.waist_cm, null); assert.equal(entry.weight_kg, 81); assert.equal(entry.chest_cm, 100);
        await service.removeMeasurement({ id: entry.id, field: 'weight_kg' });
        await service.removeMeasurement({ id: entry.id, field: 'chest_cm' });
        assert.equal((await service.list()).length, 0);
    } finally { h.sqlite.close(); }
});
