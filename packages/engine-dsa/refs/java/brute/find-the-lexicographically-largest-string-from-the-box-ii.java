import java.util.*;

class Solution {
    private String word;
    private String best;

    private void cut(int start, int left) {
        int n = word.length();
        if (left == 1) {
            String last = word.substring(start);
            if (last.compareTo(best) > 0) best = last;
            return;
        }
        for (int end = start + 1; end <= n - left + 1; end++) {
            String piece = word.substring(start, end);
            if (piece.compareTo(best) > 0) best = piece;
            cut(end, left - 1);
        }
    }

    public String solve(String word, int numFriends) {
        this.word = word;
        this.best = "";
        cut(0, numFriends);
        return best;
    }
}
