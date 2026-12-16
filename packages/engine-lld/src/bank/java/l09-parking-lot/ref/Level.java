import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class Level {
  private final long number;
  private final List<Spot> spots = new ArrayList<>();

  Level(long number, String layout) {
    this.number = number;
    int index = 0;
    for (int k = 0; k < layout.length(); k += Character.charCount(layout.codePointAt(k))) {
      String letter = new String(Character.toChars(layout.codePointAt(k)));
      Sizes.Size size = Sizes.fromLetter(letter);
      if (size == null) throw new IllegalArgumentException("Unknown spot size \"" + letter + "\"");
      spots.add(new Spot("L" + number + "-" + (index + 1), size));
      index++;
    }
  }

  public long number() { return number; }
  public List<Spot> spots() { return Collections.unmodifiableList(spots); }
}
