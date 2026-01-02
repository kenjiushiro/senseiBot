import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { GradeSchema } from "./schemas.js";
import { getTopicsForUnit } from "../kg/neo4j-client.js";

const server = new McpServer({
  name: "sensei",
  version: "1.0.0",
});

server.registerTool(
  "get_reinforcement_exercises",
  {
    description: "Get reinforcement exercises for a student and year based on the grades of each unit exam",
    inputSchema: {
      student: z
        .string()
        .describe("Name of the student"),
      year: z
        .number()
        .min(1)
        .max(5)
        .describe("Year the student belongs to"),
      exams: z
        .array(GradeSchema)
        .min(1)
        .refine(
          (grades) =>
            new Set(grades.map((g) => g.unit)).size === grades.length,
          {
            message: "Each unit can only appear once",
          },
        ),
    },
  },
  async ({ student, year, exams }) => {
    const byGrades = (min: number = 0, max: number = 10) => {
      return (exam: { grade: number, unit: number }) => {
        return exam.grade >= min && exam.grade <= max;
      }
    }

    const getTopics = async (exam: { unit: number }) => {
      return {
        unit: exam.unit,
        topics: await getTopicsForUnit(year, exam.unit)
      }
    };

    const weakTopics = await Promise.all(exams.filter(byGrades(1, 4)).map(getTopics));
    const maintenanceTopics = await Promise.all(exams.filter(byGrades(5, 8)).map(getTopics));
    const strongTopics = await Promise.all(exams.filter(byGrades(9, 10)).map(getTopics));

    console.error({ weakTopics })
    let response = `Student: ${student} needs to `;

    if (weakTopics.length) {
      response += `\nheavily reinforce the topics ${weakTopics.flatMap(x => x.topics.join(' ,'))}`;
    }

    if (maintenanceTopics.length) {
      response += `\nsomewhat reinforce the topics ${maintenanceTopics.flatMap(x => x.topics.join(' ,'))}`;
    }

    if (strongTopics.length) {
      response += `\nlightly reinforce the topics ${strongTopics.flatMap(x => x.topics.join(' ,'))}`;
    }

    return {
      content: [
        {
          type: "text",
          text: response
        },
      ],
    };
  },
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Sensei MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
