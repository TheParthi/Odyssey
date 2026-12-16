import java.util.*;

class Solution {
    public int[] solve(String s) {
        String[] groups = {"aeiouAEIOU", "bcdfghjklmnpqrstvwxyzBCDFGHJKLMNPQRSTVWXYZ", "0123456789", " "};
        int[] counts = new int[4];
        for (int i = 0; i < s.length(); i++) {
            for (int g = 0; g < groups.length; g++) {
                if (groups[g].indexOf(s.charAt(i)) >= 0) counts[g]++;
            }
        }
        return counts;
    }
}
