import java.util.*;

class Solution {
    public int[] solve(int[] nums, Op[] ops) {
        List<Integer> all = new ArrayList<>();
        for (int x : nums) all.add(x);
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("show")) {
                int found = -1;
                for (int x : all) {
                    int seen = 0;
                    for (int y : all) {
                        if (y == x) seen++;
                    }
                    if (seen == 1) {
                        found = x;
                        break;
                    }
                }
                out.add(found);
            } else {
                all.add(o.a1);
            }
        }
        int[] ans = new int[out.size()];
        for (int i = 0; i < ans.length; i++) ans[i] = out.get(i);
        return ans;
    }
}
