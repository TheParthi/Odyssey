import java.util.*;

class Solution {
    private List<Integer> masks = new ArrayList<>(), lens = new ArrayList<>();

    public int solve(String[] arr) {
        for (String w : arr) {
            int m = 0;
            boolean ok = true;
            for (char ch : w.toCharArray()) {
                int bit = 1 << (ch - 'a');
                if ((m & bit) != 0) ok = false;
                m |= bit;
            }
            if (ok) { masks.add(m); lens.add(w.length()); }
        }
        return dfs(0, 0, 0);
    }

    private int dfs(int i, int used, int len) {
        if (i == masks.size()) return len;
        int best = dfs(i + 1, used, len);
        if ((used & masks.get(i)) == 0) best = Math.max(best, dfs(i + 1, used | masks.get(i), len + lens.get(i)));
        return best;
    }
}
