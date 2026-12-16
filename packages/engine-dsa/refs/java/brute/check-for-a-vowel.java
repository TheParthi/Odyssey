import java.util.*;

class Solution {
    public boolean solve(String ch) {
        String vowels = "aeiouAEIOU";
        for (int k = 0; k < vowels.length(); k++) {
            if (vowels.charAt(k) == ch.charAt(0)) return true;
        }
        return false;
    }
}
