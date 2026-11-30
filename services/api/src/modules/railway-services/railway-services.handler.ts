import { z } from "zod";
import { MUMBAI_STATIONS, RAILWAY_LINES, type RailwayLineMeta, type StationMeta } from "@railpulse/constants";
import { RailwayLineSchema } from "@railpulse/contracts";
import { executeApiHandler, type ApiRequestContext, type HttpResponse } from "../../core/http";
import { parseWithSchema } from "../../core/validation";

const StationsQuerySchema = z.object({
  line: RailwayLineSchema.optional(),
});

export function listRailwayLines(): RailwayLineMeta[] {
  return Object.values(RAILWAY_LINES);
}

export function listStations(line?: z.infer<typeof RailwayLineSchema>): readonly StationMeta[] {
  if (!line) return MUMBAI_STATIONS;
  return MUMBAI_STATIONS.filter((station) => station.lines.includes(line));
}

export async function handleListLines(
  ctx: ApiRequestContext,
): Promise<HttpResponse<{ lines: RailwayLineMeta[] }>> {
  return executeApiHandler(ctx, async () => ({
    data: { lines: listRailwayLines() },
  }));
}

export async function handleListStations(
  ctx: ApiRequestContext,
): Promise<HttpResponse<{ stations: readonly StationMeta[] }>> {
  return executeApiHandler(ctx, async () => {
    const query = parseWithSchema(StationsQuerySchema, ctx.query ?? {}, "stations query");
    return {
      data: { stations: listStations(query.line) },
    };
  });
}
