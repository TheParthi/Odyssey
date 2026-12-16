import java.util.List;

public interface SuggestionStrategy {
  List<Suggestion> suggest(ConnectionGraph graph, String user, List<String> everyone);
}
