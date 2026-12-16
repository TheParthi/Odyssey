import java.util.*;

class Solution {
    public String solve(String[] prices, int target) {
        List<Integer> fracs = new ArrayList<>();
        long low = 0;
        for (String p : prices) {
            long milli = Math.round(Double.parseDouble(p) * 1000);
            low += Math.floorDiv(milli, 1000L);
            long f = Math.floorMod(milli, 1000L);
            if (f != 0) fracs.add((int) f);
        }
        if (target < low || target > low + fracs.size()) return "-1";
        long ups = target - low, error = 0;
        fracs.sort(Collections.reverseOrder());
        for (int i = 0; i < fracs.size(); i++) error += i < ups ? 1000 - fracs.get(i) : fracs.get(i);
        return String.format("%d.%03d", error / 1000, error % 1000);
    }
}
