public class DeadLetter {
  final String sub;
  final Message msg;

  DeadLetter(String sub, Message msg) {
    this.sub = sub;
    this.msg = msg;
  }
}
