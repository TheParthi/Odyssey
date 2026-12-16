import java.util.*;

class Solution {
    public boolean[] solve(int n, Op[] ops) {
        int[] label = new int[n];
        for (int i = 0; i < n; i++) label[i] = i;
        List<Boolean> out = new ArrayList<>();
        for (Op op : ops) {
            int la = label[op.a1], lb = label[op.a2];
            if (op.op.equals("same")) out.add(la == lb);
            else if (la != lb)
                for (int x = 0; x < n; x++) if (label[x] == lb) label[x] = la;
        }
        boolean[] res = new boolean[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
