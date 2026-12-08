export function nodeMajorSatisfies(required: string, running: string): boolean {
 const minimum = /^>=\s*(\d+)$/.exec(required.trim());
 const actual = /^(\d+)(?:\.|$)/.exec(running.trim());
 return !!minimum && !!actual && Number(actual[1]) >= Number(minimum[1]);
}
