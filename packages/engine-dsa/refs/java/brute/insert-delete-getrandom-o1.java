import java.util.*;

class Solution {
    private final ArrayList<Integer> list = new ArrayList<>();

    public Solution() {
    }

    public boolean insert(int a1) {
        if (list.indexOf(a1) != -1) return false;
        list.add(a1);
        return true;
    }

    public int random(int a1) {
        int i = (int) ((long) a1 * list.size() / 100);
        return list.get(i);
    }

    public boolean remove(int a1) {
        int at = list.indexOf(a1);
        if (at == -1) return false;
        int last = list.remove(list.size() - 1);
        if (at < list.size()) list.set(at, last);
        return true;
    }
}
