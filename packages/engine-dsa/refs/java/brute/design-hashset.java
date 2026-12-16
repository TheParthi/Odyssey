import java.util.*;

class MyHashSet {
    private final ArrayList<Integer> keys = new ArrayList<>();

    void add(int key) {
        if (!contains(key)) keys.add(key);
    }

    void remove(int key) {
        int i = keys.indexOf(key);
        if (i != -1) keys.remove(i);
    }

    boolean contains(int key) {
        for (int k : keys) if (k == key) return true;
        return false;
    }
}

class Solution {
    public boolean[] solve(Op[] ops) {
        MyHashSet set = new MyHashSet();
        List<Boolean> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.op.equals("add")) set.add(op.a1);
            else if (op.op.equals("remove")) set.remove(op.a1);
            else out.add(set.contains(op.a1));
        }
        boolean[] res = new boolean[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
