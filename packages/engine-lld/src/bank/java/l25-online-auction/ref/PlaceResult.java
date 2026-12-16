/** The message for a placed bid, and who was outbid (null when nobody was). */
public class PlaceResult {
  final String text;
  final String outbid;

  PlaceResult(String text, String outbid) {
    this.text = text;
    this.outbid = outbid;
  }
}
