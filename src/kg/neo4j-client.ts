import neo4j from 'neo4j-driver';

export const driver = neo4j.driver(
  'neo4j+s://70c73c6e.databases.neo4j.io',
  neo4j.auth.basic(
    'neo4j',
    'PPpqkhhwjmErRNQL1NqerYQ9K-MqM24lIFCrxZy15-g'
  )
);

export async function getTopicsForUnit(year: number, unit: number) {
  const session = driver.session();
  try {
    const res = await session.run(
      `
      MATCH (:Year {number: $year})
            -[:HAS_UNIT]->(:Unit {number: $unit})
            -[:HAS_TOPIC]->(t:Topic)
      RETURN t.name AS topic
      `,
      { year, unit }
    );

    return res.records.map(r => r.get("topic"));
  } finally {
    await session.close();
  }
}
