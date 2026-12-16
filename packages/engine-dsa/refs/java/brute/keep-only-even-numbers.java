import java.util.*;

class Solution {
    public int[] solve(int[] nums) {
        List<Integer> arr = new ArrayList<>();
        for (int x : nums) arr.add(x);
        int i = 0;
        while (i < arr.size()) {
            if (arr.get(i) % 2 != 0) arr.remove(i);
            else i++;
        }
        int[] out = new int[arr.size()];
        for (int k = 0; k < out.length; k++) out[k] = arr.get(k);
        return out;
    }
}
