import java.util.*;

class Solution {
    public int[] solve(int[] asteroids) {
        List<Integer> row = new ArrayList<>();
        for (int a : asteroids) row.add(a);
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int i = 0; i + 1 < row.size(); i++) {
                int a = row.get(i), b = row.get(i + 1);
                if (a > 0 && b < 0) {
                    long diff = (long) a + b;
                    if (diff > 0) row.remove(i + 1);
                    else if (diff < 0) row.remove(i);
                    else { row.remove(i + 1); row.remove(i); }
                    changed = true;
                    break;
                }
            }
        }
        int[] out = new int[row.size()];
        for (int i = 0; i < out.length; i++) out[i] = row.get(i);
        return out;
    }
}
