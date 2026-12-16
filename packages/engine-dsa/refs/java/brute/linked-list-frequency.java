import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        List<Integer> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            boolean seen = false;
            for (int p = 0; p < i; p++) {
                if (values[p] == values[i]) seen = true;
            }
            if (!seen) {
                int count = 0;
                for (int q = i; q < n; q++) {
                    if (values[q] == values[i]) count++;
                }
                out.add(count);
            }
        }
        int[] ans = new int[out.size()];
        for (int i = 0; i < ans.length; i++) ans[i] = out.get(i);
        return ans;
    }
}
