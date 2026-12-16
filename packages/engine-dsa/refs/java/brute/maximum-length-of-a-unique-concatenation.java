import java.util.*;

class Solution {
    public int solve(String[] arr) {
        int best = 0;
        for (int mask = 0; mask < (1 << arr.length); mask++) {
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < arr.length; i++) if (((mask >> i) & 1) == 1) s.append(arr[i]);
            Set<Character> set = new HashSet<>();
            for (int i = 0; i < s.length(); i++) set.add(s.charAt(i));
            if (set.size() == s.length() && s.length() > best) best = s.length();
        }
        return best;
    }
}
