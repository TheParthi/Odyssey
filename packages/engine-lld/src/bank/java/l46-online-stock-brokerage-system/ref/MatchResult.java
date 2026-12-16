import java.util.List;

public class MatchResult {
  final List<Trade> trades;
  final boolean selfTrade;

  MatchResult(List<Trade> trades, boolean selfTrade) {
    this.trades = trades;
    this.selfTrade = selfTrade;
  }
}
