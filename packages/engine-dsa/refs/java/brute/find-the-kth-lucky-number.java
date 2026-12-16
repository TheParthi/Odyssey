import java.util.*;

class Solution {
    public String solve(int k) {
        List<String> list = new ArrayList<>();
        list.add("4");
        list.add("7");
        int head = 0;
        while (list.size() < k) {
            list.add(list.get(head) + "4");
            list.add(list.get(head) + "7");
            head++;
        }
        return list.get(k - 1);
    }
}
