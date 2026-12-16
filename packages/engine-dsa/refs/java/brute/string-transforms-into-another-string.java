import java.util.*;

class Solution {
    public boolean solve(String str1, String str2) {
        if (str1.equals(str2)) {
            return true;
        }
        int n = str1.length();
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j < n; j++) {
                if (str1.charAt(i) == str1.charAt(j) && str2.charAt(i) != str2.charAt(j)) {
                    return false;
                }
            }
        }
        int distinct = 0;
        for (int i = 0; i < str2.length(); i++) {
            if (str2.indexOf(str2.charAt(i)) == i) {
                distinct++;
            }
        }
        return distinct < 26;
    }
}
