import java.util.*;

class Solution {
    public int[][] solve(int[][] encoded1, int[][] encoded2) {
        List<Integer> a = new ArrayList<>(), b = new ArrayList<>();
        for (int[] e : encoded1) for (int t = 0; t < e[1]; t++) a.add(e[0]);
        for (int[] e : encoded2) for (int t = 0; t < e[1]; t++) b.add(e[0]);
        List<int[]> ans = new ArrayList<>();
        for (int pos = 0; pos < a.size(); pos++) {
            int p = a.get(pos) * b.get(pos);
            if (!ans.isEmpty() && ans.get(ans.size() - 1)[0] == p) ans.get(ans.size() - 1)[1]++;
            else ans.add(new int[] {p, 1});
        }
        return ans.toArray(new int[0][]);
    }
}
