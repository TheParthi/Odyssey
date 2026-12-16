import java.util.*;

class Solution {
    private Map<String, Boolean> memo = new HashMap<>();

    public boolean solve(String s) {
        return canWin(s);
    }

    private boolean canWin(String board) {
        Boolean got = memo.get(board);
        if (got != null) return got;
        for (int i = 0; i + 1 < board.length(); i++) {
            if (board.charAt(i) == '+' && board.charAt(i + 1) == '+') {
                String next = board.substring(0, i) + "--" + board.substring(i + 2);
                if (!canWin(next)) {
                    memo.put(board, true);
                    return true;
                }
            }
        }
        memo.put(board, false);
        return false;
    }
}
