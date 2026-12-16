import java.util.*;

class Solution {
    public boolean solve(String[] a, String[] b) {
        String[][] lists = { a, b };
        int[] pos = { 1, 0 };
        int turn = 1;
        String last = a[0];
        while (pos[turn] < lists[turn].length) {
            String w = lists[turn][pos[turn]++];
            if (w.compareTo(last) > 0 && (w.charAt(0) == last.charAt(0) || w.charAt(0) == last.charAt(0) + 1)) {
                last = w;
                turn = 1 - turn;
            }
        }
        return turn == 1;
    }
}
