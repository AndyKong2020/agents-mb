migrate(app => {
    // PocketBase number fields default to zero. The payload preserves score presence.
    const group = `CASE WHEN json_type(payload, '$.result.score') IS NULL THEN 2
        WHEN json_type(payload, '$.result.qualified') IS 'true' THEN 0 ELSE 1 END`
    for (const [direction, sort] of [['max', 'DESC'], ['min', 'ASC']]) {
        const view = app.findCollectionByNameOrId('leaders_' + direction)
        view.viewQuery = `SELECT p.id, p.rank, p.round, p.score, p.payload, (${group}) AS score_group
            FROM publications p WHERE p.id IN (
                SELECT id FROM (
                    SELECT id, ROW_NUMBER() OVER (
                        PARTITION BY rank ORDER BY (${group}), score ${sort}, round ASC
                    ) AS place FROM publications
                ) WHERE place = 1
            )`
        app.save(view)
    }
}, app => {
    const gate = "json_type(payload, '$.result.qualified') IS 'true'"
    for (const [direction, sort] of [['max', 'DESC'], ['min', 'ASC']]) {
        const view = app.findCollectionByNameOrId('leaders_' + direction)
        view.viewQuery = `SELECT p.id, p.rank, p.round, p.score, p.payload, (${gate}) AS meets_gate
            FROM publications p WHERE p.id IN (
                SELECT id FROM (
                    SELECT id, ROW_NUMBER() OVER (
                        PARTITION BY rank ORDER BY (${gate}) DESC, score ${sort}, round ASC
                    ) AS place FROM publications
                ) WHERE place = 1
            )`
        app.save(view)
    }
})
