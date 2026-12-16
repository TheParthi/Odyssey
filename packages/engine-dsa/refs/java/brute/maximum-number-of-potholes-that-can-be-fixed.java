import java.util.*;

class Solution {
    List<Integer> runs = new ArrayList<>();
    int best(int r, int left) {
        if (r == runs.size()) return 0;
        int top = best(r + 1, left);
        for (int c = 1; c <= runs.get(r) && c + 1 <= left; c++) top = Math.max(top, c + best(r + 1, left - c - 1));
        return top;
    }
    public int solve(String road, int budget) {
        int len = 0;
        for (int i = 0; i < road.length(); i++) {
            if (road.charAt(i) == 'x') len++;
            else if (len > 0) { runs.add(len); len = 0; }
        }
        if (len > 0) runs.add(len);
        return best(0, budget);
    }
}
