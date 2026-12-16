import java.util.*;

class Solution {
    public String[] solve(String[] list1, String[] list2) {
        int best = Integer.MAX_VALUE;
        List<String> res = new ArrayList<>();
        for (int i = 0; i < list1.length; i++) {
            for (int j = 0; j < list2.length; j++) {
                if (!list1[i].equals(list2[j])) continue;
                if (i + j < best) {
                    best = i + j;
                    res = new ArrayList<>();
                    res.add(list1[i]);
                } else if (i + j == best) {
                    res.add(list1[i]);
                }
            }
        }
        return res.toArray(new String[0]);
    }
}
