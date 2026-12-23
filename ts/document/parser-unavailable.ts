/** A format's parser cannot run on this machine; no page of the format can be read. */
export class ParserUnavailable extends Error {
  override readonly name = "ParserUnavailable";
}
