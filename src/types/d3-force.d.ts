declare module "d3-force" {
  export interface SimulationNodeDatum {
    index?: number;
    x?: number;
    y?: number;
    vx?: number;
    vy?: number;
    fx?: number | null;
    fy?: number | null;
  }

  export interface SimulationLinkDatum<NodeDatum extends SimulationNodeDatum> {
    source: NodeDatum | string | number;
    target: NodeDatum | string | number;
  }

  export interface Force<NodeDatum extends SimulationNodeDatum> {
    (alpha: number): void;
    initialize(nodes: NodeDatum[]): void;
  }

  export interface Simulation<NodeDatum extends SimulationNodeDatum> {
    force(name: string, force: Force<NodeDatum> | null): this;
    randomSource(source: () => number): this;
    stop(): this;
    tick(iterations?: number): this;
  }

  export interface ForceLink<
    NodeDatum extends SimulationNodeDatum,
    LinkDatum extends SimulationLinkDatum<NodeDatum>,
  > extends Force<NodeDatum> {
    id(accessor: (node: NodeDatum) => string): this;
    distance(accessor: (link: LinkDatum) => number): this;
    strength(value: number): this;
  }

  export interface ForceManyBody<NodeDatum extends SimulationNodeDatum>
    extends Force<NodeDatum> {
    strength(accessor: number | ((node: NodeDatum) => number)): this;
  }

  export interface ForceCollide<NodeDatum extends SimulationNodeDatum>
    extends Force<NodeDatum> {
    iterations(value: number): this;
  }

  export interface ForceAxis<NodeDatum extends SimulationNodeDatum>
    extends Force<NodeDatum> {
    strength(value: number): this;
  }

  export function forceSimulation<NodeDatum extends SimulationNodeDatum>(
    nodes?: NodeDatum[],
  ): Simulation<NodeDatum>;

  export function forceLink<
    NodeDatum extends SimulationNodeDatum,
    LinkDatum extends SimulationLinkDatum<NodeDatum>,
  >(links?: LinkDatum[]): ForceLink<NodeDatum, LinkDatum>;

  export function forceManyBody<NodeDatum extends SimulationNodeDatum>(): ForceManyBody<NodeDatum>;

  export function forceCollide<NodeDatum extends SimulationNodeDatum>(
    radius: number | ((node: NodeDatum) => number),
  ): ForceCollide<NodeDatum>;

  export function forceX<NodeDatum extends SimulationNodeDatum>(
    x: number,
  ): ForceAxis<NodeDatum>;

  export function forceY<NodeDatum extends SimulationNodeDatum>(
    y: number,
  ): ForceAxis<NodeDatum>;
}
