import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Catalog {
  private final Map<String, Copy> copies = new HashMap<>();
  private final Map<String, List<Copy>> byIsbn = new HashMap<>();

  public void add(Book book, long count) {
    List<Copy> shelf = byIsbn.get(book.isbn());
    if (shelf == null) shelf = new ArrayList<>();
    for (long i = 0; i < count; i++) {
      Copy copy = new Copy(book.isbn() + "-" + (shelf.size() + 1), book);
      shelf.add(copy);
      copies.put(copy.id(), copy);
    }
    byIsbn.put(book.isbn(), shelf);
  }

  /** The first copy not on loan, or null when every copy is out. */
  public Copy firstAvailable(String isbn) {
    List<Copy> list = byIsbn.get(isbn);
    if (list == null) throw new IllegalArgumentException("No book with ISBN " + isbn);
    for (Copy copy : list) if (copy.isAvailable()) return copy;
    return null;
  }

  public Copy copy(String id) {
    Copy copy = copies.get(id);
    if (copy == null) throw new IllegalArgumentException("No copy " + id);
    return copy;
  }
}
