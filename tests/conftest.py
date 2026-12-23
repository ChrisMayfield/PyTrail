"""Fixtures for the tests that run Skulpt in Node, which are skipped if either is missing."""

import os
import shutil
import urllib.request

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".cache")
SKULPT = "https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/"


def skulpt_folder():
    """Download Skulpt into .cache the first time.

    Returns:
        str: The folder, or None if the download fails.
    """
    os.makedirs(CACHE, exist_ok=True)
    for name in ("skulpt.min.js", "skulpt-stdlib.js"):
        target = os.path.join(CACHE, name)
        if not os.path.exists(target):
            try:
                urllib.request.urlretrieve(SKULPT + name, target)
            except OSError:
                return None
    return CACHE


@pytest.fixture(scope="session")
def node():
    """Skip the test if Node is missing."""
    if not shutil.which("node"):
        pytest.skip("Node is not installed")


@pytest.fixture(scope="session")
def skulpt(node):
    """Skip the test if Skulpt can't be downloaded.

    Returns:
        str: The folder that has Skulpt.
    """
    folder = skulpt_folder()
    if folder is None:
        pytest.skip("couldn't download Skulpt")
    return folder
