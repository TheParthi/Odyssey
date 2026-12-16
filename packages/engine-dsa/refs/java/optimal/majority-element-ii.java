import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        Integer el1 = null, el2 = null;
        int c1 = 0, c2 = 0;
        for (int x : nums) {
            if (c1 == 0 && !Integer.valueOf(x).equals(el2)) { el1 = x; c1 = 1; }
            else if (c2 == 0 && !Integer.valueOf(x).equals(el1)) { el2 = x; c2 = 1; }
            else if (Integer.valueOf(x).equals(el1)) c1++;
            else if (Integer.valueOf(x).equals(el2)) c2++;
            else { c1--; c2--; }
        }
        List<Integer> res = new ArrayList<>();
        for (Integer el : new Integer[]{el1, el2}) {
            if (el == null) continue;
            int count = 0;
            for (int x : nums) if (x == el) count++;
            if (count > nums.length / 3) res.add(el);
        }
        Collections.sort(res);
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
