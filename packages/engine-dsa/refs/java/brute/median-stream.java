import java.util.*;

class Solution {
    public double[] solve(Op[] ops) {
        List<Integer> sorted = new ArrayList<>();
        List<Double> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.type.equals("add")) {
                int i = 0;
                while (i < sorted.size() && sorted.get(i) < op.value) i++;
                sorted.add(i, op.value);
            } else {
                int n = sorted.size(), mid = n >> 1;
                out.add(n % 2 == 1 ? (double) sorted.get(mid) : ((double) sorted.get(mid - 1) + sorted.get(mid)) / 2);
            }
        }
        double[] res = new double[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
