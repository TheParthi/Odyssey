import java.util.*;

class Solution {
    public int[] solve(int a, int b) {
        List<Long> path = new ArrayList<>();
        long x = b;
        path.add(x);
        while (x > a) {
            if (x % 2 == 0) x /= 2;
            else if (x % 10 == 1) x = (x - 1) / 10;
            else return new int[0];
            path.add(x);
        }
        if (x != a) return new int[0];
        int[] out = new int[path.size()];
        for (int i = 0; i < out.length; i++) out[i] = (int) (long) path.get(out.length - 1 - i);
        return out;
    }
}
