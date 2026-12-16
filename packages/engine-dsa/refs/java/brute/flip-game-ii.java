import java.util.*;

class Solution {
    public boolean solve(String s) {
        return canWin(s);
    }

    private boolean canWin(String board) {
        for (int i = 0; i + 1 < board.length(); i++) {
            if (board.charAt(i) == '+' && board.charAt(i + 1) == '+') {
                String next = board.substring(0, i) + "--" + board.substring(i + 2);
                if (!canWin(next)) return true;
            }
        }
        return false;
    }
}
