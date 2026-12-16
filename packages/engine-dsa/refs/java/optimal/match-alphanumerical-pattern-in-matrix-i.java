import java.util.*;

class Solution {
    public int[] solve(int[][] board, String[] pattern) {
        int r = pattern.length, c = pattern[0].length();
        for (int i = 0; i + r <= board.length; i++)
            for (int j = 0; j + c <= board[0].length; j++)
                if (fits(board, pattern, i, j)) return new int[] { i, j };
        return new int[] { -1, -1 };
    }

    private boolean fits(int[][] board, String[] pattern, int i, int j) {
        Map<Character, Integer> toDigit = new HashMap<>();
        Map<Integer, Character> toSym = new HashMap<>();
        for (int x = 0; x < pattern.length; x++) {
            for (int y = 0; y < pattern[0].length(); y++) {
                char p = pattern[x].charAt(y);
                int d = board[i + x][j + y];
                if (p <= '9' && p - '0' != d) return false;
                if (toDigit.getOrDefault(p, d) != d) return false;
                if (toSym.getOrDefault(d, p) != p) return false;
                toDigit.put(p, d);
                toSym.put(d, p);
            }
        }
        return true;
    }
}
