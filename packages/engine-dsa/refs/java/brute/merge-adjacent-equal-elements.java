import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> a = new ArrayList<>();
        for (int v : nums) a.add(v);
        int i = 0;
        while (i < a.size() - 1) {
            if (a.get(i).equals(a.get(i + 1))) {
                int merged = a.get(i) * 2;
                a.remove(i + 1);
                a.set(i, merged);
                i = 0;
            } else {
                i++;
            }
        }
        int[] out = new int[a.size()];
        for (int k = 0; k < out.length; k++) out[k] = a.get(k);
        return out;
    }
}
