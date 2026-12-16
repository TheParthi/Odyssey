import java.util.*;

class Solution {
    public boolean solve(String s) {
        int odd = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.indexOf(s.charAt(i)) == i) {
                int count = 0;
                for (int j = 0; j < s.length(); j++) {
                    if (s.charAt(j) == s.charAt(i)) {
                        count++;
                    }
                }
                if (count % 2 == 1) {
                    odd++;
                }
            }
        }
        return odd <= 1;
    }
}
