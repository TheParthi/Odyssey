import java.util.*;

class Solution {
    public int[] solve(int[] values, int pos) {
        int at = pos - 1;
        List<Integer> out = new ArrayList<>();
        out.add(values[at]);
        for (int p = at - 1; p >= 0; p--) {
            out.add(0, values[p]);
        }
        for (int q = at + 1; q < values.length; q++) {
            out.add(values[q]);
        }
        int[] ans = new int[out.size()];
        for (int i = 0; i < ans.length; i++) ans[i] = out.get(i);
        return ans;
    }
}
