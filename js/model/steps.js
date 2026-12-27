// Short ways to write one step of a pipe line.
export const UP = [0, 1, 0];
export const DOWN = [0, -1, 0];
export const RIGHT = [1, 0, 0];
export const LEFT = [-1, 0, 0];
export const FRONT = [0, 0, 1];
export const BACK = [0, 0, -1];

/** Paint for the pipes, by what flows in them. Fittings keep their real metal. */
export const PIPE = { hot: 'pipeHot', cold: 'pipeCold', gas: 'pipeGas', condensate: 'pipeCondensate', relief: 'pipeRelief' };

export const SIZE = { cu_34: '3/4', cu_1: '1', cu_112: '1-1/2', cu_2: '2', cu_212: '2-1/2', cu_3: '3' };

/** A piece of copper with a set amount showing between its two fittings. */
export const pipeStep = (part, exposed, mat) => ({ part, exposed, opts: { size: SIZE[part], mat } });
/** A piece of copper stretched to close the line. */
export const pipeFill = (part, mat) => ({ part, fill: true, opts: { size: SIZE[part], mat } });
export const ab = (part, extra = {}) => ({ part, entry: 'a', exit: 'b', ...extra });
/** Threaded side first, or press side first. */
export const threadToPress = (part) => ({ part, entry: 'thread', exit: 'press' });
export const pressToThread = (part) => ({ part, entry: 'press', exit: 'thread' });
/** A tee met from its side, so its straight run lies along `run` (run_b points that way). */
export const teeOnBranch = (part, run) => ({ part, entry: 'branch', ref: [1, 0, 0], up: run });
