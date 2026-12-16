import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        boolean allZero = true;
        for (int x : nums) if (x != 0) allZero = false;
        if (allZero) return new int[0];
        List<Integer> pos = new ArrayList<>(), neg = new ArrayList<>();
        for (int x : nums) { if (x >= 0) pos.add(x); else neg.add(x); }
        int[] out = new int[nums.length];
        long sum = 0;
        int p = 0, q = 0;
        for (int k = 0; k < nums.length; k++) {
            if (sum <= 0) { sum += pos.get(p); out[k] = pos.get(p++); }
            else { sum += neg.get(q); out[k] = neg.get(q++); }
        }
        return out;
    }
}
