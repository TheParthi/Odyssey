import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        List<Integer> times = new ArrayList<>();
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("hit")) {
                times.add(o.a1);
            } else {
                int count = 0;
                for (int s : times) {
                    if (s > o.a1 - 300) count++;
                }
                out.add(count);
            }
        }
        int[] ans = new int[out.size()];
        for (int i = 0; i < ans.length; i++) ans[i] = out.get(i);
        return ans;
    }
}
